import { beforeAll, describe, expect, it } from "vitest";
import { criarPessoa, novoCliente, ok, servidor, uuid, type Pessoa } from "./apoio";

let empA: string, empB: string, a1: string, a2: string, b1: string;
let colab: Pessoa, colega: Pessoa, gestor: Pessoa, gestor2: Pessoa, adminA: Pessoa, geral: Pessoa, colabB: Pessoa, adminB: Pessoa;

const ato = (p: Pessoa, obra: string, extra: Record<string, unknown> = {}) =>
  p.db.rpc("criar_ato_inseguro", { p_chave: uuid(), p_obra: obra, p_local: "Eixo B", p_categoria: "altura", p_descricao: "Sem cinto no andaime", ...extra }).single<{ id: string; numero: string; repetido: boolean }>();
const reconhecer = (p: Pessoa, obra: string, extra: Record<string, unknown> = {}) =>
  p.db.rpc("criar_reconhecimento", { p_chave: uuid(), p_obra: obra, p_local: "Pátio", p_categoria: "epi", p_descricao: "Usou todos os EPIs", ...extra }).single<{ id: string; numero: string }>();
const ve = async (p: Pessoa, tabela: string, id: string, coluna = "id") => (await ok(p.db.from(tabela).select("*").eq(coluna, id))).length;
const amanha = new Date(Date.now() + 864e5).toISOString().slice(0, 10);

beforeAll(async () => {
  const s = uuid().slice(0, 6);
  const emp = await ok(servidor.from("empresas").insert([{ nome: `Empresa A ${s}`, permite_anonimo: true }, { nome: `Empresa B ${s}`, permite_anonimo: false }]).select());
  [empA, empB] = emp.map((e: { id: string }) => e.id);
  const ob = await ok(servidor.from("obras").insert([{ nome: "A1", empresa_id: empA }, { nome: "A2", empresa_id: empA }, { nome: "B1", empresa_id: empB }]).select());
  [a1, a2, b1] = ob.map((o: { id: string }) => o.id);
  [colab, colega, gestor, gestor2, adminA, geral, colabB, adminB] = await Promise.all([
    criarPessoa("colab", { empresa_id: empA, obra_id: a1, funcao: "Montador" }),
    criarPessoa("colega", { empresa_id: empA, obra_id: a1, funcao: "Soldador" }),
    criarPessoa("gestor", { empresa_id: empA, perfil: "gestor" }, [a1]),
    criarPessoa("gestor2", { empresa_id: empA, perfil: "gestor" }, [a2]),
    criarPessoa("admina", { empresa_id: empA, perfil: "admin" }),
    criarPessoa("geral", { perfil: "admin", admin_geral: true }),
    criarPessoa("colabb", { empresa_id: empB, obra_id: b1 }),
    criarPessoa("adminb", { empresa_id: empB, perfil: "admin" }),
  ]);
});

describe("isolamento por empresa e obra", () => {
  it("mostra o registro só para quem deve ver", async () => {
    const r = await ok(ato(colab, a1));
    expect(r.numero).toMatch(/^AI-\d{4}-\d{6}$/);
    for (const p of [colab, gestor, adminA, geral]) expect(await ve(p, "atos_inseguros", r.id)).toBe(1);
    for (const p of [colega, gestor2, colabB, adminB]) {
      expect(await ve(p, "atos_inseguros", r.id)).toBe(0);
      expect(await ve(p, "atos_identificacao", r.id, "ato_id")).toBe(0);
      expect(await ve(p, "historico", r.id, "ato_id")).toBe(0);
    }
  });
  it("impede registrar em obra de outros", async () => {
    expect((await ato(colab, a2)).error?.message).toMatch(/não pode registrar/);
    expect((await ato(colab, b1)).error?.message).toMatch(/não pode registrar/);
    expect((await ato(gestor, a2)).error).toBeTruthy();
  });
  it("não abre nada a quem não entrou", async () => {
    const db = novoCliente();
    for (const t of ["empresas", "usuarios", "atos_inseguros", "reconhecimentos", "fotos", "notificacoes"])
      expect((await db.from(t).select("*")).error).toBeTruthy();
    expect((await db.rpc("obras_para_registro")).error).toBeTruthy();
    expect((await db.rpc("instalado")).error).toBeTruthy();
  });
  it("isola usuários, empresas, indicadores e auditoria", async () => {
    expect((await ok(colab.db.from("usuarios").select("id"))).map((u: { id: string }) => u.id)).toEqual([colab.id]);
    expect(await ve(adminB, "usuarios", colab.id)).toBe(0);
    expect(await ve(adminB, "empresas", empA)).toBe(0);
    expect(await ve(gestor, "usuarios", colab.id)).toBe(1);
    expect(await ok(colabB.db.rpc("pessoas_da_obra", { p_obra: a1 }))).toEqual([]);
    expect((await ok(adminB.db.rpc("indicadores", { p_empresa: empA }))).atos).toBe(0);
    expect((await ok(colab.db.rpc("indicadores"))).atos).toBe(0);
    expect(await ve(adminB, "auditoria", empA, "empresa_id")).toBe(0);
    expect(await ve(adminA, "auditoria", empA, "empresa_id")).toBeGreaterThan(0);
    expect(await ok(gestor.db.from("auditoria").select("id"))).toEqual([]);
  });
  it("corta o acesso de quem foi desativado, mesmo com sessão aberta", async () => {
    const p = await criarPessoa("saiu", { empresa_id: empA, obra_id: a1 });
    const r = await ok(ato(p, a1));
    await ok(servidor.from("usuarios").update({ ativo: false }).eq("id", p.id).select());
    expect(await ve(p, "atos_inseguros", r.id)).toBe(0);
    expect((await ato(p, a1)).error).toBeTruthy();
  });
});

describe("escalada de privilégio", () => {
  it("ninguém grava direto nas tabelas", async () => {
    for (const p of [colab, gestor, adminA]) {
      expect((await p.db.from("usuarios").update({ perfil: "admin", admin_geral: true }).eq("id", p.id)).error).toBeTruthy();
      expect((await p.db.from("gestor_obras").insert({ usuario_id: p.id, obra_id: b1 })).error).toBeTruthy();
      expect((await p.db.from("atos_inseguros").update({ status: "encerrado" }).eq("obra_id", a1)).error).toBeTruthy();
      expect((await p.db.from("historico").delete().gt("id", 0)).error).toBeTruthy();
    }
  });
  const salvar = (p: Pessoa, id: string, extra: Record<string, unknown> = {}) =>
    p.db.rpc("salvar_usuario", { p_id: id, p_usuario: "teste.x", p_nome: "Teste colega", p_matricula: null, p_funcao: "Soldador", p_perfil: "colaborador", p_admin_geral: false, p_empresa: empA, p_obra: a1, p_obras_geridas: [], p_ativo: true, ...extra });
  it("só administradores alteram usuários, e nunca o próprio nível", async () => {
    expect((await salvar(colab, colab.id, { p_perfil: "admin" })).error).toBeTruthy();
    expect((await salvar(gestor, colega.id)).error).toBeTruthy();
    expect((await salvar(adminA, adminA.id, { p_perfil: "admin", p_admin_geral: true })).error).toBeTruthy();
    expect((await salvar(adminA, colega.id)).error).toBeNull();
    expect((await salvar(adminA, colega.id, { p_perfil: "admin", p_admin_geral: true })).error).toBeTruthy();
    expect((await salvar(adminA, geral.id)).error).toBeTruthy();
    expect((await salvar(adminB, colega.id, { p_empresa: empB, p_obra: b1 })).error).toBeTruthy();
    expect((await salvar(adminA, colega.id, { p_perfil: "gestor", p_obras_geridas: [b1] })).error).toBeTruthy();
    expect(await ok(adminA.db.rpc("posso_administrar_usuario", { p_id: geral.id }))).toBe(false);
  });
  it("funções de servidor não são chamáveis pelo aplicativo", async () => {
    expect((await adminA.db.rpc("vincular_foto", { p_ato: uuid(), p_reconhecimento: null, p_tipo: "registro", p_caminho: "x" })).error).toBeTruthy();
    expect((await adminA.db.rpc("reservar_push")).error).toBeTruthy();
    expect((await adminA.db.rpc("instalar", { p_id: colab.id, p_usuario: "x", p_nome: "x", p_empresa: "x", p_obra: "x" })).error).toBeTruthy();
  });
  it("histórico é imutável até para o servidor", async () => {
    expect((await servidor.from("historico").delete().gt("id", 0)).error).toBeTruthy();
    expect((await servidor.from("auditoria").update({ operacao: "x" }).gt("id", 0)).error).toBeTruthy();
  });
});

describe("anonimato", () => {
  it("não deixa rastro do autor em nenhuma tabela", async () => {
    const r = await ok(ato(colab, a1, { p_anonimo: true, p_envolvido_nome: "Fulano" }));
    const linhas = [
      ...(await ok(servidor.from("atos_inseguros").select("*").eq("id", r.id))),
      ...(await ok(servidor.from("atos_identificacao").select("*").eq("ato_id", r.id))),
      ...(await ok(servidor.from("historico").select("*").eq("ato_id", r.id))),
      ...(await ok(servidor.from("notificacoes").select("*").eq("link", `/atos/${r.id}`))),
      ...(await ok(servidor.from("auditoria").select("*").eq("registro_id", r.id))),
    ];
    expect(linhas.length).toBeGreaterThan(3);
    expect(JSON.stringify(linhas)).not.toContain(colab.id);
    expect(JSON.stringify(linhas)).not.toContain("Teste colab");
    expect(await ve(colab, "atos_inseguros", r.id)).toBe(0);
    expect(await ve(gestor, "atos_inseguros", r.id)).toBe(1);
  });
  it("notifica também o gestor que registrou, para não revelá-lo", async () => {
    const r = await ok(ato(gestor, a1, { p_anonimo: true }));
    const n = await ok(servidor.from("notificacoes").select("usuario_id").eq("link", `/atos/${r.id}`));
    expect(n.map((x: { usuario_id: string }) => x.usuario_id)).toContain(gestor.id);
  });
  it("respeita a configuração da empresa e não pode ser desfeito", async () => {
    expect((await ato(colabB, b1, { p_anonimo: true })).error?.message).toMatch(/não permite/);
    const r = await ok(ato(colab, a1, { p_anonimo: true }));
    expect((await servidor.from("atos_inseguros").update({ anonimo: false }).eq("id", r.id)).error).toBeTruthy();
    expect((await servidor.from("atos_identificacao").insert({ ato_id: r.id, autor_id: colab.id })).error).toBeTruthy();
  });
});

describe("tratativa", () => {
  const tratar = (p: Pessoa, id: string, status: string, extra: Record<string, unknown> = {}) =>
    p.db.rpc("tratar_ato", { p_ato: id, p_status: status, p_classificacao: "alto", p_responsavel: colega.id, p_prazo: amanha, p_acao: "Instalar linha de vida", p_exige_evidencia: true, ...extra });
  it("percorre o fluxo completo com responsável e evidência", async () => {
    const r = await ok(ato(colab, a1, { p_envolvido_nome: "Fulano" }));
    expect((await tratar(gestor2, r.id, "em_analise")).error).toBeTruthy();
    expect((await tratar(colab, r.id, "em_analise")).error).toBeTruthy();
    expect((await tratar(gestor, r.id, "acao_definida", { p_responsavel: null })).error?.message).toMatch(/Defina/);
    expect((await tratar(gestor, r.id, "concluido")).error?.message).toMatch(/não permitida/);
    expect((await tratar(gestor, r.id, "acao_definida", { p_responsavel: colabB.id })).error).toBeTruthy();
    expect((await tratar(gestor, r.id, "acao_definida", { p_prazo: "2020-01-01" })).error?.message).toMatch(/passado/);
    expect((await tratar(gestor, r.id, "acao_definida")).error).toBeNull();
    // Responsável vê o registro, mas não vê autor nem envolvido.
    expect(await ve(colega, "atos_inseguros", r.id)).toBe(1);
    expect(await ve(colega, "atos_identificacao", r.id, "ato_id")).toBe(0);
    expect(JSON.stringify(await ok(colega.db.from("historico").select("*").eq("ato_id", r.id)))).not.toContain(colab.id);
    const andar = (s: string) => colega.db.rpc("atualizar_andamento", { p_ato: r.id, p_status: s });
    expect((await andar("em_andamento")).error).toBeNull();
    expect((await andar("concluido")).error?.message).toMatch(/foto/);
    expect((await andar("encerrado")).error).toBeTruthy();
    await ok(servidor.rpc("vincular_foto", { p_ato: r.id, p_reconhecimento: null, p_tipo: "evidencia", p_caminho: `t/${uuid()}.jpg`, p_ator: colega.id }).then((x) => ({ ...x, data: true })));
    expect((await andar("concluido")).error).toBeNull();
    const n = await ok(servidor.from("notificacoes").select("usuario_id,tipo").eq("link", `/atos/${r.id}`));
    expect(n).toContainEqual({ usuario_id: colega.id, tipo: "acao_atribuida" });
    expect(n).toContainEqual({ usuario_id: colab.id, tipo: "acao_concluida" });
    expect((await tratar(gestor, r.id, "encerrado")).error).toBeNull();
    expect((await tratar(gestor, r.id, "em_analise")).error?.message).toMatch(/comentário/);
    expect((await tratar(gestor, r.id, "encerrado", { p_classificacao: "baixo" })).error?.message).toMatch(/Reabra/);
  });
  it("avisa prazo próximo e atraso uma única vez", async () => {
    const r = await ok(ato(colab, a1));
    await ok(tratar(gestor, r.id, "acao_definida").then((x) => ({ ...x, data: true })));
    const tipos = async () => (await ok(servidor.from("notificacoes").select("tipo").eq("link", `/atos/${r.id}`).in("tipo", ["prazo_proximo", "acao_atrasada"]))).map((x: { tipo: string }) => x.tipo);
    await servidor.rpc("processar_prazos"); await servidor.rpc("processar_prazos");
    expect(await tipos()).toEqual(["prazo_proximo"]);
    await ok(servidor.from("atos_inseguros").update({ prazo: "2026-01-01" }).eq("id", r.id).select());
    await servidor.rpc("processar_prazos"); await servidor.rpc("processar_prazos");
    expect(new Set(await tipos())).toEqual(new Set(["prazo_proximo", "acao_atrasada"]));
  });
  it("não duplica no reenvio e avisa risco iminente", async () => {
    const p_chave = uuid();
    const x = await ok(ato(colab, a1, { p_chave, p_risco_iminente: true }));
    const y = await ok(ato(colab, a1, { p_chave, p_risco_iminente: true }));
    expect(y).toEqual({ ...x, repetido: true });
    expect((await ok(servidor.from("notificacoes").select("tipo").eq("link", `/atos/${x.id}`)))[0].tipo).toBe("risco_critico");
  });
  it("numeração não se repete em envios simultâneos", async () => {
    const rs = await Promise.all(Array.from({ length: 12 }, () => ok(ato(colab, a1))));
    expect(new Set(rs.map((r) => r.numero)).size).toBe(12);
  });
});

describe("reconhecimento", () => {
  it("só aparece aos colegas depois de validado; foto só se publicada", async () => {
    const r = await ok(reconhecer(colab, a1, { p_reconhecido_id: colega.id }));
    const caminho = `t/${uuid()}.jpg`;
    await servidor.storage.from("fotos").upload(caminho, new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" }), { contentType: "image/jpeg" });
    await servidor.rpc("vincular_foto", { p_ato: null, p_reconhecimento: r.id, p_tipo: "registro", p_caminho: caminho });
    const baixa = async (p: Pessoa) => !(await p.db.storage.from("fotos").download(caminho)).error;
    const outro = await criarPessoa("outro", { empresa_id: empA, obra_id: a2 });
    expect(await ve(outro, "reconhecimentos", r.id)).toBe(0);
    expect((await colab.db.rpc("validar_reconhecimento", { p_id: r.id, p_aprovar: true })).error).toBeTruthy();
    expect((await gestor.db.rpc("validar_reconhecimento", { p_id: r.id, p_aprovar: true })).error).toBeNull();
    expect(await ve(outro, "reconhecimentos", r.id)).toBe(1);
    expect(await ve(colabB, "reconhecimentos", r.id)).toBe(0);
    expect([await baixa(gestor), await baixa(colab), await baixa(outro), await baixa(colabB), await baixa(adminB)]).toEqual([true, true, false, false, false]);
    await gestor.db.rpc("validar_reconhecimento", { p_id: r.id, p_aprovar: true, p_foto_publica: true });
    expect([await baixa(outro), await baixa(colabB)]).toEqual([true, false]);
    expect((await ok(outro.db.rpc("destaques"))).pessoas[0].nome).toBe("Teste colega");
    // Ninguém envia, troca ou apaga arquivos direto.
    expect((await colab.db.storage.from("fotos").upload(`t/${uuid()}.jpg`, new Blob(["x"], { type: "image/jpeg" }))).error).toBeTruthy();
    await colab.db.storage.from("fotos").remove([caminho]);
    expect(await baixa(gestor)).toBe(true);
  });
  it("recusa autorreconhecimento", async () => {
    expect((await reconhecer(colab, a1, { p_reconhecido_id: colab.id })).error?.message).toMatch(/outra pessoa/);
  });
});

it("indicadores batem com os registros e não citam envolvidos", async () => {
  const p = await criarPessoa("ind", { empresa_id: empB, obra_id: b1 });
  await ok(ato(p, b1, { p_envolvido_nome: "Nome Sigiloso" }));
  await ok(ato(p, b1, { p_categoria: "eletrica" }));
  await ok(reconhecer(p, b1, { p_reconhecido_nome: "Maria Souza" }));
  const i = await ok(adminB.db.rpc("indicadores", { p_obra: b1 }));
  expect([i.atos, i.atitudes, i.aguardando_analise, i.participantes]).toEqual([2, 1, 2, 1]);
  expect(i.por_colaborador).toEqual([{ nome: "Teste ind", atos: 2, atitudes: 1 }]);
  expect(JSON.stringify(i)).not.toContain("Sigiloso");
  const f = await ok(adminB.db.rpc("indicadores", { p_obra: b1, p_categoria: "ato:eletrica" }));
  expect([f.atos, f.atitudes]).toEqual([1, 0]);
});

describe("outra empresa envolvida", () => {
  it("é opcional, unifica a grafia, filtra e não dá acesso a ninguém", async () => {
    const nome = `Montadora ${uuid().slice(0, 6)}`;
    const um = await ok(ato(colab, a1, { p_outra_empresa: nome }));
    const dois = await ok(ato(colab, a1, { p_outra_empresa: `  ${nome.toUpperCase().replace(" ", "   ")} ` }));
    await ok(reconhecer(colab, a1, { p_reconhecido_nome: "Maria Souza", p_outra_empresa: nome }));
    const propria = (await ok(servidor.from("empresas").select("nome").eq("id", empA).single())).nome;
    const tres = await ok(ato(colab, a1, { p_outra_empresa: propria }));
    const gravado = async (id: string) => (await ok(gestor.db.from("atos_inseguros").select("outra_empresa").eq("id", id).single())).outra_empresa;
    expect([await gravado(um.id), await gravado(dois.id), await gravado(tres.id)]).toEqual([nome, nome, null]);
    const i = await ok(gestor.db.rpc("indicadores", { p_outra_empresa: nome }));
    expect([i.atos, i.atitudes]).toEqual([2, 1]);
    expect(i.por_outra_empresa).toEqual([{ nome, atos: 2, atitudes: 1 }]);
    expect(await ok(colab.db.rpc("outras_empresas"))).toContain(nome);
    expect(await ok(colabB.db.rpc("outras_empresas"))).not.toContain(nome);
    expect((await novoCliente().rpc("outras_empresas")).error).toBeTruthy();
    // A gestão corrige na tratativa, e a mudança fica no histórico.
    expect((await gestor.db.rpc("tratar_ato", { p_ato: um.id, p_status: "em_analise", p_outra_empresa: "Outra Ltda" })).error).toBeNull();
    expect(await gravado(um.id)).toBe("Outra Ltda");
    expect(JSON.stringify(await ok(gestor.db.from("historico").select("detalhe").eq("ato_id", um.id)))).toContain("Outra Ltda");
  });
});

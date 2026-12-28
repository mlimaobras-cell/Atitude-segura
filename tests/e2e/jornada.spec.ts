import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { expect, test, type Browser, type Page } from "@playwright/test";
import ExcelJS from "exceljs";
import sharp from "sharp";

const TELAS = "test-results/telas";
let codigo = "";
let foto: Buffer;
const senhas: Record<string, string> = {};
const foto1 = () => ({ name: "IMG_0001.jpg", mimeType: "image/jpeg", buffer: foto });
const sql = (q: string) => execFileSync("psql", ["postgresql://postgres:postgres@127.0.0.1:54322/postgres", "-Atc", q]).toString().trim();
const tela = (p: Page, nome: string) => p.screenshot({ path: `${TELAS}/${nome}.png`, fullPage: true });

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  codigo = fs.readFileSync(".env.local", "utf8").match(/CODIGO_INSTALACAO=(.*)/)![1];
  expect(sql("select count(*) from public.usuarios"), "rode 'npx supabase db reset' antes").toBe("0");
  fs.mkdirSync(TELAS, { recursive: true });
  // Imagem grande, com metadados, como a de um celular.
  foto = await sharp({ create: { width: 4000, height: 3000, channels: 3, noise: { type: "gaussian", mean: 128, sigma: 40 }, background: "#888" } })
    .jpeg({ quality: 90 }).withExif({ IFD0: { Make: "MarcaSecreta", Model: "AparelhoX" } }).toBuffer();
});

async function entrar(browser: Browser, usuario: string, primeira = false) {
  const p = await (await browser.newContext()).newPage();
  await p.goto("/");
  await expect(p).toHaveURL(/entrar/);
  await p.getByLabel("Usuário").fill(usuario);
  await p.getByLabel("Senha", { exact: true }).fill(senhas[usuario]);
  await p.getByRole("button", { name: "Entrar" }).click();
  if (primeira) {
    if (usuario !== "ana.admin") {
      await expect(p).toHaveURL(/trocar-senha/);
      senhas[usuario] = `Obra-Segura-${usuario.length}77`;
      await p.getByLabel("Nova senha").fill(senhas[usuario]);
      await p.getByLabel("Repita a senha").fill(senhas[usuario]);
      await p.getByRole("button", { name: "Salvar senha" }).click();
    }
    await expect(p).toHaveURL(/termo/);
    await p.getByRole("button", { name: "Li e estou ciente" }).click();
  }
  await expect(p.getByRole("heading", { name: /^Olá/ })).toBeVisible();
  return p;
}

async function cadastrar(p: Page, d: { nome: string; usuario: string; funcao: string; gestor?: boolean }) {
  await p.goto("/admin/usuarios/novo");
  await p.getByLabel("Nome completo").fill(d.nome);
  await p.getByLabel("Usuário para entrar").fill(d.usuario);
  await p.getByLabel("Função").fill(d.funcao);
  if (d.gestor) {
    await p.getByLabel("Nível de acesso").selectOption("gestor");
    await p.getByLabel("Obra Teste Norte", { exact: true }).check();
  }
  await p.getByLabel(/Obra em que trabalha/).selectOption({ label: "Obra Teste Norte" });
  await p.getByRole("button", { name: "Cadastrar" }).click();
  await expect(p.getByText("Anote agora")).toBeVisible();
  senhas[d.usuario] = await p.locator("dd.font-mono").innerText();
}

test("instala, cadastra e configura", async ({ browser, page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/instalacao/);
  await tela(page, "01-instalacao");
  senhas["ana.admin"] = "senha-da-ana-123";
  const preencher = async (c: string) => {
    await page.getByLabel("Código de instalação").fill(c);
    await page.getByLabel("Empresa").fill("Empresa Teste");
    await page.getByLabel("Primeira obra").fill("Obra Teste Norte");
    await page.getByLabel("Seu nome completo").fill("Ana Admin");
    await page.getByLabel("Usuário para entrar").fill("ana.admin");
    await page.getByLabel(/^Senha/).fill(senhas["ana.admin"]);
    await page.getByRole("button", { name: "Instalar" }).click();
  };
  await preencher("errado");
  await expect(page.getByText("Código de instalação incorreto")).toBeVisible();
  await expect(page.getByLabel("Empresa")).toHaveValue("Empresa Teste");
  await preencher(codigo);
  await expect(page).toHaveURL(/entrar/);
  await tela(page, "02-entrar");
  await page.goto("/instalacao");
  await expect(page).toHaveURL(/entrar/);

  const ana = await entrar(browser, "ana.admin", true);
  await ana.goto("/painel");
  await expect(ana.getByText("Ainda não há registros")).toBeVisible();
  await ana.goto("/admin/empresas");
  await ana.locator("summary", { hasText: "Empresa Teste" }).click();
  await ana.getByLabel(/Permitir registro anônimo/).first().check();
  await ana.getByRole("button", { name: "Salvar" }).click();
  await expect(ana.getByText("Aceita anônimo")).toBeVisible();
  await ana.goto("/admin/obras");
  await ana.locator("summary", { hasText: "Obra Teste Norte" }).click();
  await ana.getByLabel("Contato da Segurança").first().fill("Ana");
  await ana.getByLabel("Telefone de emergência").first().fill("(11) 90000-0000");
  await ana.getByRole("button", { name: "Salvar" }).click();
  await expect(ana.getByText("Sem telefone de emergência")).toBeHidden();
  await cadastrar(ana, { nome: "Gil Gestor", usuario: "gil.gestor", funcao: "Engenheiro", gestor: true });
  await cadastrar(ana, { nome: "Caio Colaborador", usuario: "caio", funcao: "Montador" });
  await cadastrar(ana, { nome: "Davi Soldador", usuario: "davi", funcao: "Soldador" });
  await tela(ana, "03-usuario-criado");
  await ana.goto("/admin/usuarios");
  await expect(ana.getByText("Gil Gestor")).toBeVisible();
  await tela(ana, "04-usuarios");
});

test("colaborador registra ato com foto, anônimo e elogio", async ({ browser }) => {
  const caio = await entrar(browser, "caio", true);
  await tela(caio, "05-inicio");
  await caio.getByRole("link", { name: /Registrar ato inseguro/ }).click();
  await caio.getByText("Trabalho em altura").click();
  await caio.getByLabel("Onde foi?").fill("Bloco B, 3º pavimento");
  await caio.getByLabel("O que você viu?").fill("Colega no andaime sem cinto de segurança. Era Davi Soldador, da montadora teste.");
  await caio.getByLabel(/Outra empresa envolvida/).fill("Montadora Teste");
  await caio.getByRole("button", { name: "Queda de pessoa" }).click();
  await caio.locator('input[type=file][multiple]').setInputFiles(foto1());
  await expect(caio.getByAltText("Foto 1")).toBeVisible();
  await caio.getByLabel("Pessoa envolvida (opcional)").fill("Davi");
  await caio.getByRole("button", { name: /Davi Soldador/ }).click();
  await tela(caio, "06-form-ato");
  // Sinal cai no envio: nada se perde e o reenvio não duplica.
  await caio.context().setOffline(true);
  await caio.getByRole("button", { name: "Enviar registro" }).click();
  await expect(caio.getByText(/Sem conexão/)).toBeVisible();
  await caio.context().setOffline(false);
  await caio.getByRole("button", { name: "Enviar registro" }).click();
  await expect(caio.getByText("Registro enviado")).toBeVisible();
  await expect(caio.getByText(/AI-\d{4}-000001/)).toBeVisible();
  await expect(caio.getByText(/não pôde/)).toBeHidden();
  await tela(caio, "07-confirmacao");

  await caio.goto("/registrar/ato");
  await caio.getByLabel("Há perigo grave acontecendo agora").check();
  await expect(caio.getByRole("link", { name: /Ligar para Ana/ })).toHaveAttribute("href", "tel:11900000000");
  await caio.getByText("Instalações elétricas").click();
  await caio.getByLabel("Onde foi?").fill("Subsolo");
  await caio.getByLabel("O que você viu?").fill("Quadro elétrico aberto e energizado.");
  await caio.locator('input[type=file][multiple]').setInputFiles(foto1());
  await expect(caio.getByAltText("Foto 1")).toBeVisible();
  await caio.getByLabel("Anônimo").check();
  await tela(caio, "08-form-anonimo");
  await caio.getByRole("button", { name: "Enviar registro" }).click();
  await expect(caio.getByText("Registro enviado")).toBeVisible();
  // Nem no banco nem no arquivo da foto fica a identidade de quem registrou.
  const id = sql("select id from auth.users where email like 'caio@%'");
  const ato = sql("select id from atos_inseguros where anonimo");
  expect(sql(`select count(*) from storage.objects where name like '${ato}/%'`)).toBe("1");
  expect(sql(`select coalesce(owner_id, 'nulo') from storage.objects where name like '${ato}/%'`)).toBe("nulo");
  const despejo = sql(`select row_to_json(o)::text from storage.objects o where name like '${ato}/%' union all select row_to_json(h)::text from historico h where ato_id='${ato}' union all select row_to_json(a)::text from atos_inseguros a where id='${ato}' union all select row_to_json(n)::text from notificacoes n where link like '%${ato}'`);
  expect(despejo).not.toContain(id);

  await caio.goto("/registrar/atitude");
  await caio.getByLabel("Quem merece o elogio?").fill("davi");
  await caio.getByRole("button", { name: /Davi Soldador/ }).click();
  await expect(caio.getByLabel(/Função dessa pessoa/)).toHaveValue("Soldador");
  await caio.getByText("Uso correto dos EPIs").click();
  await caio.getByLabel("Onde foi?").fill("Oficina");
  await caio.getByLabel("Conte o que aconteceu").fill("Parou o serviço para trocar a máscara de solda danificada.");
  await caio.locator('input[type=file][multiple]').setInputFiles(foto1());
  await expect(caio.getByAltText("Foto 1")).toBeVisible();
  await tela(caio, "09-form-atitude");
  await caio.getByRole("button", { name: "Enviar elogio" }).click();
  await expect(caio.getByText("Registro enviado")).toBeVisible();

  await caio.goto("/meus-registros");
  await expect(caio.getByRole("listitem")).toHaveCount(2);
  await expect(caio.getByText("Instalações elétricas")).toBeHidden();
  await tela(caio, "10-meus-registros");
  // Páginas de gestão devolvem ao início; relatórios são recusados.
  for (const r of ["/painel", "/relatorios", "/admin/usuarios", "/reconhecimentos"]) { await caio.goto(r); await expect(caio).toHaveURL(/3100\/$/); }
  expect((await caio.request.get("/api/relatorios?inicio=2026-01-01&fim=2026-12-31")).status()).toBe(403);
});

test("gestor trata, responsável corrige, elogio é validado", async ({ browser }) => {
  const gil = await entrar(browser, "gil.gestor", true);
  await tela(gil, "11-inicio-gestor");
  await gil.goto("/notificacoes");
  await expect(gil.getByText("Risco grave e iminente")).toBeVisible();
  await tela(gil, "12-avisos");
  await gil.getByText("Novo ato inseguro registrado").click();
  await expect(gil.getByRole("heading", { name: "Trabalho em altura" })).toBeVisible();
  await expect(gil.getByText("Caio Colaborador", { exact: true })).toBeVisible();
  await expect(gil.getByText("Davi Soldador", { exact: true })).toBeVisible();
  const imagem = gil.getByAltText("Foto da situação 1");
  await expect(imagem).toBeVisible();
  const bytes = await (await gil.request.get((await imagem.getAttribute("src"))!)).body();
  expect(bytes.length).toBeLessThan(1_000_000);
  expect((await sharp(bytes).metadata()).exif).toBeUndefined();

  await gil.getByText("Alto", { exact: true }).click();
  await gil.getByLabel("Responsável pela correção").selectOption({ label: "Davi Soldador · Soldador" });
  await gil.getByLabel("Prazo").fill(new Date(Date.now() + 864e5).toISOString().slice(0, 10));
  await gil.getByLabel("Ação corretiva").fill("Instalar linha de vida e refazer o DDS de trabalho em altura.");
  await gil.getByLabel(/Exigir foto da correção/).check();
  await gil.getByLabel("Status").selectOption("acao_definida");
  await tela(gil, "13-tratativa");
  await gil.getByRole("button", { name: "Salvar" }).click();
  await expect(gil.getByText("Status: Novo registro para Ação corretiva definida")).toBeVisible();

  const davi = await entrar(browser, "davi", true);
  await davi.getByText("Ações sob sua responsabilidade").click();
  await davi.getByText("Colega no andaime").click();
  await expect(davi.getByText("Registrado por")).toBeHidden();
  await expect(davi.getByText("Caio Colaborador")).toBeHidden();
  await davi.getByLabel("Status").selectOption("concluido");
  await davi.getByRole("button", { name: "Salvar" }).click();
  await expect(davi.getByText(/Anexe a foto da correção/)).toBeVisible();
  await davi.locator('input[type=file][multiple]').setInputFiles(foto1());
  await expect(davi.getByAltText("Foto 1")).toBeVisible();
  await davi.getByRole("button", { name: "Salvar" }).click();
  await expect(davi.getByText(/para Concluído/)).toBeVisible();
  await expect(davi.getByAltText("Foto da correção 1")).toBeVisible();
  await tela(davi, "14-responsavel-concluiu");

  await gil.goto("/reconhecimentos");
  await gil.getByText("Davi Soldador").click();
  await gil.getByLabel(/Mostrar a foto/).check();
  await tela(gil, "15-validar");
  await gil.getByRole("button", { name: "Validar e destacar" }).click();
  await expect(gil.getByText("Reconhecimento validado")).toBeVisible();
  await davi.goto("/destaques");
  await expect(davi.getByText("Reconhecimentos que você recebeu")).toBeVisible();
  await expect(davi.getByAltText("Foto 1").first()).toBeVisible();
  await tela(davi, "16-destaques");

  await gil.goto("/atos");
  await tela(gil, "17-lista-atos");
  await gil.goto("/painel");
  await expect(gil.getByText("Evolução mensal")).toBeVisible();
  await tela(gil, "18-painel");
  await expect(gil.getByRole("heading", { name: "Registros com outras empresas" })).toBeVisible();
  await gil.goto("/atos");
  await gil.getByRole("button", { name: /Filtros/ }).click();
  await gil.getByLabel("Outra empresa envolvida").selectOption("Montadora Teste");
  await gil.getByRole("button", { name: "Filtrar" }).click();
  await expect(gil).toHaveURL(/outra=Montadora/);
  await expect(gil.getByText("Com Montadora Teste")).toHaveCount(1);
  await expect(gil.getByText("Quadro elétrico aberto")).toBeHidden();
  await gil.goto("/painel?categoria=ato:altura");
  await expect(gil.getByText("Riscos mais frequentes")).toBeVisible();
  await expect(gil.getByText("Atitudes mais reconhecidas")).toBeHidden();
});

test("relatórios em PDF e Excel", async ({ browser }) => {
  const gil = await entrar(browser, "gil.gestor");
  await gil.goto("/relatorios");
  await tela(gil, "19-relatorios");
  await gil.locator("#mensal-obra").selectOption({ label: "Obra Teste Norte" });
  for (const [botao, n] of [["PDF", 0], ["Excel", 0], ["PDF", 1], ["Excel", 1]] as const) {
    const [d] = await Promise.all([gil.waitForEvent("download"), gil.getByRole("button", { name: botao }).nth(n).click()]);
    const caminho = `${TELAS}/${n ? "periodo" : "mensal"}.${botao === "PDF" ? "pdf" : "xlsx"}`;
    await d.saveAs(caminho);
    if (botao === "PDF") expect(fs.readFileSync(caminho).subarray(0, 5).toString()).toBe("%PDF-");
    else {
      const w = new ExcelJS.Workbook();
      await w.xlsx.readFile(caminho);
      expect(w.worksheets.map((x) => x.name)).toEqual(["Resumo", "Atos inseguros", "Atitudes seguras", "Fotografias"]);
      expect(w.getWorksheet("Atos inseguros")!.rowCount).toBe(3);
      const tudo = JSON.stringify(w.worksheets.map((x) => x.getSheetValues()));
      expect(tudo).not.toContain("Caio"); // quem registrou não vai para o relatório
    }
  }
});

test("relatório para auditoria oculta e declara", async ({ browser }) => {
  const gil = await entrar(browser, "gil.gestor");
  await gil.goto("/relatorios");
  const form = gil.locator("section", { hasText: "Relatório para auditoria" });
  await tela(gil, "19b-auditoria-externa");
  const baixar = async (botao: "PDF" | "Excel", nome: string) => {
    const [d] = await Promise.all([gil.waitForEvent("download"), form.getByRole("button", { name: botao }).click()]);
    expect(d.suggestedFilename()).toContain("auditoria");
    await d.saveAs(`${TELAS}/${nome}`);
  };
  const ler = async (nome: string) => {
    const w = new ExcelJS.Workbook();
    await w.xlsx.readFile(`${TELAS}/${nome}`);
    return { abas: w.worksheets.map((x) => x.name), tudo: JSON.stringify(w.worksheets.map((x) => x.getSheetValues())) };
  };
  await baixar("PDF", "auditoria.pdf");
  await baixar("Excel", "auditoria.xlsx");
  const completo = await ler("auditoria.xlsx");
  expect(completo.abas).toEqual(["Resumo", "Atos inseguros", "Atitudes seguras"]);
  for (const x of ["Davi", "Caio", "ontadora"]) expect(completo.tudo).not.toContain(x);
  for (const x of ["[nome omitido]", "[empresa omitida]", "Empresa Teste", "Informações omitidas", "fotografias (4 nos registros listados)", "AI-", "Colega no andaime"]) expect(completo.tudo).toContain(x);
  // Com categoria, o que ficou de fora é contado e a outra parte não aparece como zero.
  await form.getByLabel("Categoria").selectOption("ato:altura");
  await form.getByLabel("Nomes de outras empresas").uncheck();
  await baixar("Excel", "auditoria-altura.xlsx");
  const altura = await ler("auditoria-altura.xlsx");
  expect(altura.abas).toEqual(["Resumo", "Atos inseguros"]);
  expect(altura.tudo).toContain("Há 2 registros de outras categorias");
  expect(altura.tudo).toContain("Montadora Teste");
  expect(altura.tudo).not.toContain("Atitudes seguras");
  await form.getByLabel("Descrições, consequências e ações corretivas").check();
  await baixar("Excel", "auditoria-sem-textos.xlsx");
  expect((await ler("auditoria-sem-textos.xlsx")).tudo).not.toContain("Colega no andaime");
});

test("administrador desativa e o acesso é cortado; saída encerra a sessão", async ({ browser }) => {
  const caio = await entrar(browser, "caio");
  const ana = await entrar(browser, "ana.admin");
  await ana.goto("/admin/usuarios?busca=caio");
  await ana.getByText("Caio Colaborador").click();
  await ana.getByLabel("Situação").selectOption("nao");
  await ana.getByRole("button", { name: "Salvar" }).click();
  await expect(ana.getByText("Alterações salvas")).toBeVisible();
  await caio.goto("/");
  await expect(caio).toHaveURL(/entrar/);
  await ana.goto("/admin/auditoria");
  await expect(ana.getByText("ativo: sim → não")).toBeVisible();
  await tela(ana, "20-auditoria");
  await ana.setViewportSize({ width: 1360, height: 860 });
  await ana.goto("/painel");
  await expect(ana.getByText("Evolução mensal")).toBeVisible();
  await tela(ana, "21-painel-computador");
  await ana.goto("/perfil");
  await ana.getByRole("button", { name: "Sair" }).click();
  await expect(ana).toHaveURL(/entrar/);
  await ana.goto("/painel");
  await expect(ana).toHaveURL(/entrar/);
});

test("tarefa de prazos exige segredo e o aplicativo é instalável", async ({ request, page }) => {
  expect((await request.get("/api/tarefas/prazos")).status()).toBe(401);
  expect((await request.get("/api/tarefas/prazos", { headers: { authorization: "Bearer segredo-local" } })).status()).toBe(200);
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.display).toBe("standalone");
  for (const i of m.icons) expect((await request.get(i.src)).status()).toBe(200);
  await page.goto("/entrar");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.goto("/entrar").catch(() => {});
  await expect(page.getByText("Sem conexão")).toBeVisible();
});

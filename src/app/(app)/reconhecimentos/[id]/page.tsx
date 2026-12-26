import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { BotaoEnviar, Formulario } from "@/components/formulario";
import { GaleriaFotos } from "@/components/fotos-ver";
import { LinhaDoTempo } from "@/components/linha-do-tempo";
import { SeloStatus, Titulo } from "@/components/ui";
import { dataHora } from "@/lib/datas";
import { CATEGORIAS_ATITUDE, rotulo } from "@/lib/dominio";
import { mensagemDeErro, type Resultado } from "@/lib/erros";
import { ehId } from "@/lib/parametros";
import { enviarPushPendentes } from "@/lib/push";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Reconhecimento" };

async function validar(id: string, aprovar: boolean, f: FormData): Promise<Resultado> {
  "use server";
  const db = await clienteUsuario();
  const { error } = await db.rpc("validar_reconhecimento", {
    p_id: id, p_aprovar: aprovar, p_motivo: String(f.get("motivo") ?? "").trim() || undefined, p_foto_publica: f.get("foto_publica") === "sim",
  });
  if (error) return { erro: mensagemDeErro(error) };
  after(enviarPushPendentes);
  revalidatePath(`/reconhecimentos/${id}`);
  return { ok: true };
}

export default async function Pagina({ params }: PageProps<"/reconhecimentos/[id]">) {
  const u = await exigirUsuario();
  const { id } = await params;
  if (!ehId(id)) notFound();
  const db = await clienteUsuario();
  const [{ data: r }, { data: eventos }] = await Promise.all([
    db.from("reconhecimentos").select("*, obras(nome), fotos(caminho)").throwOnError().eq("id", id).maybeSingle(),
    db.from("historico").select("*").throwOnError().eq("reconhecimento_id", id).order("id", { ascending: false }),
  ]);
  if (!r) notFound();
  const gestao = u.perfil !== "colaborador" && !!eventos?.length && r.reconhecido_id !== u.id;
  return (
    <div className="mx-auto max-w-2xl">
      <Titulo voltar={u.perfil === "colaborador" ? "/meus-registros" : "/reconhecimentos"} apoio={<span className="tabular-nums">{r.numero}</span>}>{r.reconhecido_nome}</Titulo>
      <div className="space-y-4">
        <section className="cartao space-y-3">
          <SeloStatus status={r.status} />
          <p className="font-semibold text-verde-800">{rotulo(CATEGORIAS_ATITUDE, r.categoria)}</p>
          <p className="whitespace-pre-line wrap-anywhere">{r.descricao}</p>
          <p className="text-sm text-slate-600">{dataHora(r.ocorrido_em)} · {r.local} · {r.obras?.nome}{r.reconhecido_funcao && ` · ${r.reconhecido_funcao}`}{r.outra_empresa && <><br />Outra empresa envolvida: {r.outra_empresa}</>}<br />Reconhecido por {r.autor_nome}</p>
          <GaleriaFotos caminhos={r.fotos.map((f) => f.caminho)} legenda="Foto" />
        </section>
        {gestao && (
          <section className="cartao">
            <h2 className="mb-1 text-xl font-bold">{r.status === "aguardando" ? "Validar reconhecimento" : "Rever decisão"}</h2>
            <p className="mb-3 text-sm text-slate-600">Ao validar, o elogio aparece em Destaques para os colegas da empresa.</p>
            {r.status !== "validado" || r.fotos.length > 0 ? (
              <Formulario acao={validar.bind(null, id, true)}>
                {r.fotos.length > 0 && <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" name="foto_publica" value="sim" defaultChecked={r.foto_publica} className="size-5 shrink-0 accent-verde-700" /> Mostrar a foto em Destaques (confirme que as pessoas da foto concordam)</label>}
                <BotaoEnviar className="botao-verde w-full">{r.status === "validado" ? "Salvar" : "Validar e destacar"}</BotaoEnviar>
              </Formulario>
            ) : null}
            {r.status !== "nao_validado" && (
              <details className="mt-4 border-t border-slate-200 pt-2">
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-marinho-900">Não validar</summary>
                <Formulario acao={validar.bind(null, id, false)}>
                  <div><label className="rotulo" htmlFor="motivo">Motivo (quem elogiou poderá ler)</label><textarea id="motivo" name="motivo" rows={2} maxLength={500} required className="campo" /></div>
                  <BotaoEnviar className="botao-claro w-full">Confirmar</BotaoEnviar>
                </Formulario>
              </details>
            )}
          </section>
        )}
        {!!eventos?.length && <section className="cartao"><h2 className="mb-3 text-xl font-bold">Histórico</h2><LinhaDoTempo eventos={eventos} /></section>}
      </div>
    </div>
  );
}

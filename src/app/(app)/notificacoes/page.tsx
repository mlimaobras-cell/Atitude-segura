import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Award, CalendarClock, CircleCheck, ClipboardList, OctagonAlert, ShieldAlert, TriangleAlert } from "lucide-react";
import { AtivarPush } from "@/components/ativar-push";
import { Titulo, Vazio } from "@/components/ui";
import { dataHora } from "@/lib/datas";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Avisos" };
const ICONES = {
  novo_ato: [ShieldAlert, "text-laranja-700"], risco_critico: [OctagonAlert, "text-vermelho-700"], nova_atitude: [Award, "text-verde-700"],
  acao_atribuida: [ClipboardList, "text-marinho-600"], prazo_proximo: [CalendarClock, "text-laranja-700"], acao_atrasada: [TriangleAlert, "text-vermelho-700"], acao_concluida: [CircleCheck, "text-verde-700"],
} as const;

async function marcarTodas() {
  "use server";
  await (await clienteUsuario()).rpc("marcar_lidas");
  revalidatePath("/", "layout");
}
async function abrir(id: number) {
  "use server";
  const db = await clienteUsuario();
  const { data } = await db.from("notificacoes").select("link").throwOnError().eq("id", id).maybeSingle();
  await db.rpc("marcar_lidas", { p_id: id });
  revalidatePath("/", "layout");
  redirect(data?.link ?? "/notificacoes");
}

export default async function Pagina() {
  await exigirUsuario();
  const db = await clienteUsuario();
  const { data: avisos } = await db.from("notificacoes").select("*").throwOnError().order("id", { ascending: false }).limit(60);
  return (
    <div className="mx-auto max-w-2xl">
      <Titulo acao={avisos?.some((n) => !n.lida_em) && <form action={marcarTodas}><button className="botao-claro">Marcar todos como lidos</button></form>}>Avisos</Titulo>
      <div className="mb-4 empty:hidden"><AtivarPush /></div>
      {!avisos?.length ? <Vazio titulo="Nenhum aviso">Você será avisado aqui sobre registros, prazos e reconhecimentos.</Vazio> : (
        <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {avisos.map((n) => {
            const [Icone, cor] = ICONES[n.tipo as keyof typeof ICONES];
            return (
              <li key={n.id} className={`border-b border-slate-200 last:border-0 ${n.lida_em ? "" : "bg-laranja-50"}`}>
                <form action={abrir.bind(null, n.id)}><button className="flex w-full gap-3 p-4 text-left">
                  <Icone size={22} className={`mt-0.5 shrink-0 ${cor}`} aria-hidden />
                  <span><span className={`block ${n.lida_em ? "font-medium" : "font-bold"}`}>{n.titulo}{!n.lida_em && <span className="sr-only"> (não lido)</span>}</span><span className="block">{n.corpo}</span><span className="block text-sm text-slate-600">{dataHora(n.criado_em)}</span></span>
                </button></form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

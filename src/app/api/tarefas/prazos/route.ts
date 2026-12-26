import { createHash, timingSafeEqual } from "node:crypto";
import { enviarPushPendentes } from "@/lib/push";
import { clienteServidor } from "@/lib/supabase/servidor";

const resumo = (t: string) => createHash("sha256").update(t).digest();

/** Tarefa diária: gera avisos de prazo e os envia aos celulares. Protegida por CRON_SECRET. */
export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !timingSafeEqual(resumo(request.headers.get("authorization") ?? ""), resumo(`Bearer ${segredo}`))) {
    return new Response("Não autorizado", { status: 401 });
  }
  const { error } = await clienteServidor().rpc("processar_prazos");
  await enviarPushPendentes();
  return Response.json({ ok: !error }, { status: error ? 500 : 200 });
}

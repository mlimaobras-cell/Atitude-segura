import "server-only";
import { sendNotification } from "web-push";
import { clienteServidor } from "./supabase/servidor";

/** Envia ao celular os avisos pendentes. Sem as chaves VAPID, os avisos ficam só dentro do aplicativo. */
export async function enviarPushPendentes() {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  const contato = process.env.VAPID_CONTATO;
  if (!publica || !privada || !contato) return;
  try {
    const db = clienteServidor();
    const { data } = await db.rpc("reservar_push");
    await Promise.allSettled(
      (data ?? []).map(async (n) => {
        try {
          await sendNotification(
            { endpoint: n.endpoint, keys: { p256dh: n.p256dh, auth: n.auth } },
            JSON.stringify({ titulo: n.titulo, corpo: n.corpo, link: n.link }),
            { TTL: 86400, timeout: 8000, vapidDetails: { subject: contato, publicKey: publica, privateKey: privada } },
          );
        } catch (e) {
          const codigo = (e as { statusCode?: number }).statusCode;
          if (codigo === 404 || codigo === 410) await db.from("push_inscricoes").delete().eq("endpoint", n.endpoint);
        }
      }),
    );
  } catch {
    console.error("Falha ao enviar avisos ao celular.");
  }
}

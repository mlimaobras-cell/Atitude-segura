"use client";
import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { clienteNavegador } from "@/lib/supabase/navegador";
import { Aviso } from "./ui";

const CHAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const bytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

/** Desliga os avisos deste aparelho ao sair, para o próximo usuário não receber os avisos do anterior. */
export async function desligarPush() {
  const inscricao = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
  if (!inscricao) return;
  await clienteNavegador().rpc("remover_push", { p_endpoint: inscricao.endpoint });
  await inscricao.unsubscribe();
}

export function AtivarPush() {
  const [estado, setEstado] = useState<"" | "oferecer" | "ativo" | "bloqueado" | "erro">("");
  useEffect(() => {
    if (!CHAVE || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    navigator.serviceWorker.getRegistration().then(async (r) => {
      if (!r) return;
      const s = await r.pushManager.getSubscription();
      setEstado(s ? "ativo" : Notification.permission === "denied" ? "bloqueado" : "oferecer");
    });
  }, []);
  async function ativar() {
    try {
      if ((await Notification.requestPermission()) !== "granted") return setEstado("bloqueado");
      const r = await navigator.serviceWorker.ready;
      const s = (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(CHAVE!) })).toJSON();
      const { error } = await clienteNavegador().rpc("salvar_push", { p_endpoint: s.endpoint!, p_p256dh: s.keys!.p256dh, p_auth: s.keys!.auth });
      setEstado(error ? "erro" : "ativo");
    } catch {
      setEstado("erro");
    }
  }
  if (estado === "oferecer") return <button onClick={ativar} className="botao-primario w-full"><BellRing size={19} aria-hidden /> Receber avisos neste celular</button>;
  if (estado === "ativo") return <Aviso tom="ok">Os avisos estão ligados neste aparelho.</Aviso>;
  if (estado === "bloqueado") return <Aviso>Os avisos estão bloqueados. Libere as notificações do Atitude Segura nas configurações do navegador.</Aviso>;
  if (estado === "erro") return <Aviso tom="erro">Não foi possível ligar os avisos neste aparelho.</Aviso>;
  return null;
}

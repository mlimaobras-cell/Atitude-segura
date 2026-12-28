"use client";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { clienteNavegador } from "@/lib/supabase/navegador";
import { desligarPush } from "./ativar-push";

export function BotaoSair() {
  const [saindo, setSaindo] = useState(false);
  async function sair() {
    setSaindo(true);
    await desligarPush().catch(() => {});
    await clienteNavegador().auth.signOut({ scope: "local" });
    // Recarrega por completo para apagar da memória os dados do usuário anterior.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/entrar");
  }
  return <button onClick={sair} disabled={saindo} className="botao-perigo"><LogOut size={18} aria-hidden /> Sair</button>;
}

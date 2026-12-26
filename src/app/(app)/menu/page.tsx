import type { Metadata } from "next";
import { ListaMenu } from "@/components/navegacao";
import { Titulo } from "@/components/ui";
import { exigirPerfil } from "@/lib/sessao";

export const metadata: Metadata = { title: "Mais opções" };

export default async function Pagina() {
  const u = await exigirPerfil("gestor", "admin");
  return <><Titulo>Mais opções</Titulo><ListaMenu admin={u.perfil === "admin"} /></>;
}

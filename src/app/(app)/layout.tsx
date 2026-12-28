import Link from "next/link";
import { Bell } from "lucide-react";
import { Navegacao } from "@/components/navegacao";
import { Faixa, Marca } from "@/components/ui";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await exigirUsuario();
  const db = await clienteUsuario();
  const { count } = await db.from("notificacoes").select("id", { count: "exact", head: true }).throwOnError().is("lida_em", null);
  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">Pular para o conteúdo</a>
      <header className="sticky top-0 z-20 bg-marinho-900 pt-[env(safe-area-inset-top)] text-white">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 lg:hidden"><Marca tamanho={25} /><span className="font-titulo text-xl font-bold tracking-wide">ATITUDE SEGURA</span></Link>
          <p className="hidden text-sm text-marinho-100 lg:block">{[u.empresas?.nome, u.obras?.nome].filter(Boolean).join(" · ")}</p>
          <Link href="/notificacoes" className="relative grid size-11 place-items-center rounded-lg" aria-label={count ? `Avisos: ${count} não lidos` : "Avisos"}>
            <Bell size={23} />
            {!!count && <span className="absolute top-1 right-0.5 min-w-5 rounded-full bg-laranja-700 px-1 text-center text-xs leading-5 font-bold">{count > 99 ? "99+" : count}</span>}
          </Link>
        </div>
        <Faixa />
      </header>
      <Navegacao perfil={u.perfil} />
      <main id="conteudo" className="mx-auto max-w-5xl px-4 pt-5 pb-28 lg:px-8 lg:pb-12">{children}</main>
    </div>
  );
}

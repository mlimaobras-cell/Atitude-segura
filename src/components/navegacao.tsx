"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Building2, ChartColumn, ClipboardList, FileDown, HardHat, History, House, Settings2, ShieldAlert, ThumbsUp, UserRound, Users } from "lucide-react";
import type { Perfil } from "@/lib/dominio";
import { Marca } from "./ui";

type Item = { href: string; nome: string; Icone: typeof House };
const INICIO: Item = { href: "/", nome: "Início", Icone: House };
const MEUS: Item = { href: "/meus-registros", nome: "Meus registros", Icone: ClipboardList };
const DESTAQUES: Item = { href: "/destaques", nome: "Destaques", Icone: Award };
const PERFIL: Item = { href: "/perfil", nome: "Perfil", Icone: UserRound };
const ATOS: Item = { href: "/atos", nome: "Atos inseguros", Icone: ShieldAlert };
const RECS: Item = { href: "/reconhecimentos", nome: "Reconhecimentos", Icone: ThumbsUp };
const PAINEL: Item = { href: "/painel", nome: "Indicadores", Icone: ChartColumn };
const RELATORIOS: Item = { href: "/relatorios", nome: "Relatórios", Icone: FileDown };
const ADMIN: Item[] = [
  { href: "/admin/usuarios", nome: "Usuários", Icone: Users },
  { href: "/admin/empresas", nome: "Empresas", Icone: Building2 },
  { href: "/admin/obras", nome: "Obras", Icone: HardHat },
  { href: "/admin/auditoria", nome: "Auditoria", Icone: History },
];

export function Navegacao({ perfil }: { perfil: Perfil }) {
  const caminho = usePathname();
  const ativo = (h: string) => (h === "/" ? caminho === "/" : h === "/menu" ? /^\/(menu|admin|relatorios|reconhecimentos|destaques|perfil|meus)/.test(caminho) : caminho.startsWith(h));
  const barra: Item[] = perfil === "colaborador" ? [INICIO, { ...MEUS, nome: "Registros" }, DESTAQUES, PERFIL] : [INICIO, { ...ATOS, nome: "Atos" }, PAINEL, { href: "/menu", nome: "Mais", Icone: Settings2 }];
  const grupos: [string, Item[]][] = [
    ["", [INICIO, MEUS, DESTAQUES]],
    ...(perfil !== "colaborador" ? [["Gestão", [ATOS, RECS, PAINEL, RELATORIOS]] as [string, Item[]]] : []),
    ...(perfil === "admin" ? [["Administração", ADMIN] as [string, Item[]]] : []),
    ["", [PERFIL]],
  ];
  return (
    <>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid border-t border-slate-300 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" style={{ gridTemplateColumns: `repeat(${barra.length}, 1fr)` }}>
        {barra.map(({ href, nome, Icone }) => (
          <Link key={href} href={href} aria-current={ativo(href) ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 border-t-3 text-xs font-semibold ${ativo(href) ? "border-laranja-500 text-marinho-900" : "border-transparent text-slate-600"}`}>
            <Icone size={23} aria-hidden /> {nome}
          </Link>
        ))}
      </nav>
      <nav aria-label="Principal" className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto border-r border-marinho-800 bg-marinho-900 p-4 text-white lg:flex">
        <Link href="/" className="mb-5 flex items-center gap-3 px-2"><Marca tamanho={34} /><span className="font-titulo text-2xl leading-none font-bold tracking-wide">ATITUDE<br />SEGURA</span></Link>
        {grupos.map(([titulo, itens], i) => (
          <div key={i} className="mb-4">
            {titulo && <p className="mb-1 px-3 text-sm text-marinho-100/80">{titulo}</p>}
            {itens.map(({ href, nome, Icone }) => (
              <Link key={href} href={href} aria-current={ativo(href) ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium ${ativo(href) ? "bg-marinho-600" : "hover:bg-marinho-800"}`}>
                <Icone size={19} aria-hidden /> {nome}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </>
  );
}

/** Tela "Mais" no celular de gestores e administradores. */
export function ListaMenu({ admin }: { admin: boolean }) {
  return (
    <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {[RECS, RELATORIOS, DESTAQUES, MEUS, ...(admin ? ADMIN : []), PERFIL].map(({ href, nome, Icone }) => (
        <li key={href} className="border-b border-slate-200 last:border-0">
          <Link href={href} className="flex min-h-14 items-center gap-3 px-4 font-semibold text-marinho-900"><Icone size={21} className="text-marinho-600" aria-hidden /> {nome}</Link>
        </li>
      ))}
    </ul>
  );
}

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLICAS = ["/entrar", "/instalacao", "/privacidade", "/configuracao", "/offline", "/api/tarefas"];

/** Renova a sessão e manda para o login quem não entrou. A proteção dos dados está no banco (RLS). */
export async function proxy(request: NextRequest) {
  const caminho = request.nextUrl.pathname;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave || !process.env.SUPABASE_SECRET_KEY) {
    return caminho === "/configuracao" ? NextResponse.next() : NextResponse.redirect(new URL("/configuracao", request.url));
  }

  let resposta = NextResponse.next({ request });
  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, cabecalhos) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        Object.entries(cabecalhos ?? {}).forEach(([k, v]) => resposta.headers.set(k, v));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims && !PUBLICAS.some((p) => caminho === p || caminho.startsWith(p + "/"))) {
    const destino = new URL("/entrar", request.url);
    if (caminho !== "/") destino.searchParams.set("voltar", caminho);
    const r = NextResponse.redirect(destino);
    resposta.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|sw.js|manifest.webmanifest|.*\\.(?:png|svg|ico)$).*)"],
};

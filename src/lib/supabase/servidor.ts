import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "./tipos";

/** Cliente com a identidade de quem está logado: todas as regras de acesso do banco se aplicam. */
export async function clienteUsuario() {
  const loja = await cookies();
  return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => loja.set(name, value, options));
        } catch {
          // Em Server Components os cookies são só leitura; o proxy.ts renova a sessão.
        }
      },
    },
  });
}

/**
 * Cliente com a chave secreta: IGNORA as regras de acesso. Usar somente para criar logins,
 * guardar fotos e enviar avisos, sempre depois de conferir a permissão com clienteUsuario().
 */
export function clienteServidor() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

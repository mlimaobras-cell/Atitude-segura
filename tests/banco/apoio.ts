import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Trava de segurança: estes testes criam dados e só podem rodar no ambiente local.
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("Os testes só rodam no Supabase local.");

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
export const servidor = createClient(url, process.env.SUPABASE_SECRET_KEY!, opcoes);
export const novoCliente = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, opcoes);
export const SENHA = "senha-de-teste-123";
export const uuid = randomUUID;

export type Pessoa = { id: string; db: SupabaseClient };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Resposta = PromiseLike<any>;

/** Devolve os dados ou falha o teste com o erro do banco. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ok(p: Resposta): Promise<any> {
  const { data, error } = await p;
  if (error) throw new Error(JSON.stringify(error));
  return data;
}

export async function criarPessoa(sufixo: string, dados: Record<string, unknown>, obras: string[] = []): Promise<Pessoa> {
  const usuario = `${sufixo}.${uuid().slice(0, 8)}`;
  const email = `${usuario}@teste.example.com`;
  const { user } = await ok(servidor.auth.admin.createUser({ email, password: SENHA, email_confirm: true }));
  await ok(servidor.from("usuarios").insert({ id: user!.id, usuario, nome: `Teste ${sufixo}`, ...dados }).select());
  if (obras.length) await ok(servidor.from("gestor_obras").insert(obras.map((obra_id) => ({ usuario_id: user!.id, obra_id }))).select());
  const db = novoCliente();
  await ok(db.auth.signInWithPassword({ email, password: SENHA }));
  return { id: user!.id, db };
}

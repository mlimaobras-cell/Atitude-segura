"use client";
import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Aviso } from "@/components/ui";
import { emailDoUsuario } from "@/lib/dominio";
import { clienteNavegador } from "@/lib/supabase/navegador";

export function FormEntrar({ destino }: { destino: string }) {
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [visivel, setVisivel] = useState(false);

  // O login sai do próprio celular: assim o limite de tentativas do Supabase vale por aparelho, e não para a obra toda.
  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErro("");
    setEnviando(true);
    try {
      const { error } = await clienteNavegador().auth.signInWithPassword({ email: emailDoUsuario(String(f.get("usuario"))), password: String(f.get("senha")) });
      if (!error) return window.location.assign(destino);
      setErro(error.status === 429 ? "Muitas tentativas. Aguarde alguns minutos." : error.status && error.status < 500 ? "Usuário ou senha incorretos." : "Sem conexão com o servidor. Tente novamente.");
    } catch {
      setErro("Sem conexão. Verifique a internet e tente novamente.");
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={entrar} method="post" className="space-y-4">
      <div>
        <label className="rotulo" htmlFor="usuario">Usuário</label>
        <input id="usuario" name="usuario" className="campo" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
      </div>
      <div>
        <label className="rotulo" htmlFor="senha">Senha</label>
        <div className="relative">
          <input id="senha" name="senha" type={visivel ? "text" : "password"} className="campo pr-13" autoComplete="current-password" required />
          <button type="button" onClick={() => setVisivel(!visivel)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-600" aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}>
            {visivel ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      </div>
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <button className="botao-primario w-full" disabled={enviando}>
        {enviando && <LoaderCircle size={18} className="animate-spin" aria-hidden />} Entrar
      </button>
    </form>
  );
}

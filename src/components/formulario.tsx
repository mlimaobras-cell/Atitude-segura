"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import type { Resultado } from "@/lib/erros";
import { Aviso } from "./ui";

export function BotaoEnviar({ children, className = "botao-primario w-full", ...resto }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} {...resto}>
      {pending && <LoaderCircle size={18} className="animate-spin" aria-hidden />} {children}
    </button>
  );
}

/** Formulário que mostra o erro devolvido pelo servidor e mantém o que foi digitado. */
export function Formulario({ acao, children, className = "space-y-4", sucesso }: {
  acao: (f: FormData) => Promise<Resultado | void>;
  children: React.ReactNode;
  className?: string;
  sucesso?: string;
}) {
  const [estado, enviar] = useActionState<Resultado, FormData>(async (_, f) => (await acao(f)) ?? {}, {});
  return (
    // O React limpa o formulário após a action; cancelar o "reset" preserva o que foi digitado.
    <form action={enviar} className={className} onReset={(e) => e.preventDefault()}>
      {children}
      {estado.erro && <Aviso tom="erro">{estado.erro}</Aviso>}
      {estado.ok && sucesso && <Aviso tom="ok">{sucesso}</Aviso>}
    </form>
  );
}

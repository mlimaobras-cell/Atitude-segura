"use client";
import { Vazio } from "@/components/ui";

export default function Erro() {
  return <Vazio titulo="Não foi possível carregar" acao={<button className="botao-primario" onClick={() => window.location.reload()}>Tentar novamente</button>}>Verifique a conexão. Se continuar, avise o administrador.</Vazio>;
}

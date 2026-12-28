import Link from "next/link";
import { Vazio } from "@/components/ui";

export default function NaoEncontrada() {
  return <main className="mx-auto max-w-lg p-5 pt-16"><Vazio titulo="Não encontramos esta página" acao={<Link href="/" className="botao-primario">Ir para o início</Link>}>O registro pode não existir ou você pode não ter acesso a ele.</Vazio></main>;
}

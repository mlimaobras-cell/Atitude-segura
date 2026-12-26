import { Capa } from "@/components/capa";

export const dynamic = "force-static";

export default function Pagina() {
  return (
    <Capa titulo="Sem conexão">
      <p className="text-slate-700">Não foi possível carregar a tela. Verifique o sinal do celular e tente de novo.</p>
      <p className="mt-3 text-slate-700">Em caso de perigo imediato, não espere o aplicativo: pare a atividade e chame a Segurança do Trabalho.</p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="botao-primario mt-6 w-full">Tentar novamente</a>
    </Capa>
  );
}

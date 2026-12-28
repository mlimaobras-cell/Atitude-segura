/** Texto-base do aviso de privacidade. Ao mudar o conteúdo, atualize VERSAO_TERMO em lib/dominio.ts. */
export function TextoPrivacidade({ contato }: { contato?: string | null }) {
  return (
    <div className="space-y-4 leading-relaxed text-slate-700 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">
      <section><h2>Para que servem os registros</h2><p>Para prevenir acidentes, corrigir condições de risco e reconhecer boas práticas. Os registros não devem ser usados para expor ou constranger pessoas.</p></section>
      <section><h2>Dados que usamos</h2><ul>
        <li>Cadastro: nome, usuário, matrícula, empresa, obra e função.</li>
        <li>Registros: local, data, descrição, fotos e, quando informado, a pessoa envolvida ou reconhecida.</li>
        <li>Histórico de tratativas, avisos e alterações de cadastro.</li></ul></section>
      <section><h2>Quem pode ver</h2><ul>
        <li>Atos inseguros: quem registrou, os gestores da obra e a Segurança do Trabalho. O responsável pela correção vê a situação, mas não vê quem registrou nem quem estava envolvido.</li>
        <li>Atitudes seguras: depois de validadas, aparecem para os colegas da empresa em Destaques. A foto só aparece se for liberada na validação.</li>
        <li>O nome de pessoas envolvidas em atos inseguros não aparece em painéis nem em relatórios.</li>
        <li>A empresa pode gerar relatórios para auditorias e fiscalizações. Neles, os nomes de pessoas e as fotos vêm ocultos por padrão.</li></ul></section>
      <section><h2>Registro anônimo</h2><p>Quando a empresa permite, o registro anônimo é gravado sem nenhuma ligação com o seu usuário, e não é possível recuperar depois quem o fez. Evite escrever detalhes que identifiquem você. Os servidores de hospedagem guardam por tempo limitado registros técnicos de acesso, que não ficam disponíveis no aplicativo.</p></section>
      <section><h2>Fotos</h2><p>Fotografe a situação, evitando rostos e crachás sempre que possível. O aplicativo remove da foto a localização e os dados do aparelho.</p></section>
      <section><h2>Seus direitos</h2><p>Você pode pedir acesso, correção ou informações sobre o uso dos seus dados, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). {contato ? <>Contato: <b>{contato}</b>.</> : "Procure a Segurança do Trabalho ou o encarregado de dados da sua empresa."}</p></section>
    </div>
  );
}

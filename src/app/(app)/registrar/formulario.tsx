"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CircleCheck, LoaderCircle, OctagonAlert, Phone } from "lucide-react";
import { CampoCategoria, CampoObra, CampoOutraEmpresa, CampoPessoa, type ObraOpcao, type PessoaOpcao } from "@/components/campos-registro";
import { CampoFotos, type Foto } from "@/components/fotos-campo";
import { Aviso, Faixa } from "@/components/ui";
import { CATEGORIAS_ATITUDE, CATEGORIAS_ATO, CONSEQUENCIAS } from "@/lib/dominio";
import { enviarAtitude, enviarAto, listarPessoas, type Envio } from "./acoes";

function PerigoImediato({ obra }: { obra: ObraOpcao }) {
  return (
    <div role="alert" className="overflow-hidden rounded-xl border-2 border-vermelho-700 bg-vermelho-50">
      <Faixa cor="#b91c1c" />
      <div className="p-4 text-vermelho-800">
        <p className="flex items-center gap-2 font-titulo text-xl font-bold"><OctagonAlert size={24} aria-hidden /> Aja agora, antes do registro</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 font-medium"><li>Pare a atividade.</li><li>Afaste as pessoas da área.</li><li>Avise a Segurança do Trabalho.</li></ol>
        {obra.contato_telefone && (
          <a href={`tel:${obra.contato_telefone.replace(/[^\d+]/g, "")}`} className="botao mt-3 w-full bg-vermelho-700 text-white"><Phone size={19} aria-hidden /> Ligar para {obra.contato_nome ?? "a Segurança"}</a>
        )}
      </div>
    </div>
  );
}

export function FormularioRegistro({ tipo, obras, nome, outrasEmpresas }: { tipo: "ato" | "atitude"; obras: ObraOpcao[]; nome: string; outrasEmpresas: string[] }) {
  const [obra, setObra] = useState(obras[0]);
  const [pessoas, setPessoas] = useState<PessoaOpcao[]>([]);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [iminente, setIminente] = useState(false);
  const [anonimo, setAnonimo] = useState(false);
  const [funcao, setFuncao] = useState("");
  const [consequencia, setConsequencia] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<Envio>({});
  // A mesma chave é reenviada se a conexão cair, para o banco não criar dois registros.
  const chave = useRef("");
  const ato = tipo === "ato";

  useEffect(() => {
    let vale = true;
    listarPessoas(obra.id).then((p) => vale && setPessoas(p)).catch(() => {});
    return () => { vale = false; };
  }, [obra.id]);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const f = new FormData(e.currentTarget);
    chave.current ||= crypto.randomUUID();
    f.set("chave", chave.current);
    f.set("obra", obra.id);
    fotos.forEach((x) => f.append("fotos", x.arquivo));
    setEnviando(true);
    setResultado({});
    try {
      const r = await (ato ? enviarAto(f) : enviarAtitude(f));
      setResultado(r);
      if (r.numero) window.scrollTo(0, 0);
    } catch {
      setResultado({ erro: "Sem conexão. Nada foi perdido: toque em enviar de novo quando o sinal voltar." });
    }
    setEnviando(false);
  }

  if (resultado.numero) {
    return (
      <div className="cartao py-8 text-center">
        <CircleCheck size={60} className="mx-auto text-verde-700" aria-hidden />
        <h1 className="mt-3 text-3xl font-bold">Registro enviado</h1>
        <p className="mt-1 text-slate-600">Número <b className="text-marinho-900 tabular-nums">{resultado.numero}</b></p>
        <p className="mx-auto mt-3 max-w-sm">{ato ? "Obrigado por cuidar de quem trabalha com você. A Segurança do Trabalho já foi avisada." : "Obrigado por reconhecer quem faz o certo. O elogio aparece em Destaques depois de validado."}</p>
        {anonimo && <p className="mx-auto mt-2 max-w-sm text-sm text-slate-600">Por ser anônimo, ele não aparece em Meus registros. Anote o número se quiser citá-lo.</p>}
        {!!resultado.fotosPerdidas && <div className="mt-4 text-left"><Aviso tom="aviso">O registro foi salvo, mas {resultado.fotosPerdidas === 1 ? "uma foto não pôde" : "algumas fotos não puderam"} ser enviada{resultado.fotosPerdidas === 1 ? "" : "s"}.</Aviso></div>}
        {iminente && <div className="mt-5 text-left"><PerigoImediato obra={obra} /></div>}
        <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
          <Link href="/" className="botao-primario">Ir para o início</Link>
          <button className="botao-claro" onClick={() => window.location.reload()}>Fazer outro registro</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      {ato && (
        <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 bg-white p-4 font-semibold ${iminente ? "border-vermelho-700 text-vermelho-800" : "border-slate-300"}`}>
          <input type="checkbox" name="iminente" value="sim" checked={iminente} onChange={(e) => setIminente(e.target.checked)} className="size-6 shrink-0 accent-vermelho-700" />
          Há perigo grave acontecendo agora
        </label>
      )}
      {iminente && <PerigoImediato obra={obra} />}
      <CampoObra obras={obras} obra={obra} mudar={(o) => { setObra(o); setAnonimo(false); }} />
      {!ato && (
        <>
          <CampoPessoa key={obra.id} id="reconhecido" rotulo="Quem merece o elogio?" pessoas={pessoas} obrigatorio aoEscolher={(p) => p?.funcao && setFuncao(p.funcao)} />
          <div><label className="rotulo" htmlFor="funcao">Função dessa pessoa <span className="font-normal text-slate-600">(opcional)</span></label>
            <input id="funcao" name="funcao" className="campo" maxLength={80} value={funcao} onChange={(e) => setFuncao(e.target.value)} placeholder="ex.: Montador" /></div>
        </>
      )}
      <CampoCategoria nome="categoria" titulo={ato ? "Qual é o tipo de risco?" : "O que a pessoa fez bem?"} opcoes={ato ? CATEGORIAS_ATO : CATEGORIAS_ATITUDE} cor={ato ? "laranja" : "verde"} />
      <div><label className="rotulo" htmlFor="local">Onde foi?</label>
        <input id="local" name="local" className="campo" required minLength={2} maxLength={160} placeholder="ex.: Bloco B, 3º pavimento" /></div>
      <div><label className="rotulo" htmlFor="descricao">{ato ? "O que você viu?" : "Conte o que aconteceu"}</label>
        <textarea id="descricao" name="descricao" className="campo" rows={3} required minLength={5} maxLength={2000} placeholder={ato ? "Descreva a situação, sem julgar a pessoa" : "Descreva a atitude que merece elogio"} /></div>
      {ato && (
        <div>
          <label className="rotulo" htmlFor="consequencia">O que poderia acontecer? <span className="font-normal text-slate-600">(opcional)</span></label>
          <div className="mb-2 flex flex-wrap gap-2">
            {CONSEQUENCIAS.map((c) => (
              <button key={c} type="button" aria-pressed={consequencia === c} onClick={() => setConsequencia(consequencia === c ? "" : c)} className={`min-h-11 rounded-full border px-3.5 text-sm font-medium ${consequencia === c ? "border-marinho-900 bg-marinho-900 text-white" : "border-slate-400 bg-white"}`}>{c}</button>
            ))}
          </div>
          <input id="consequencia" name="consequencia" className="campo" maxLength={500} value={consequencia} onChange={(e) => setConsequencia(e.target.value)} placeholder="Toque em uma opção ou escreva" />
        </div>
      )}
      <div>
        <p className="rotulo">Foto <span className="font-normal text-slate-600">(opcional{ato ? "; evite mostrar rostos" : ""})</span></p>
        <CampoFotos fotos={fotos} mudar={setFotos} />
      </div>
      {ato && <CampoPessoa key={obra.id} id="envolvido" rotulo="Pessoa envolvida (opcional)" pessoas={pessoas} dica="Só a gestão da obra e a Segurança do Trabalho veem este nome. O objetivo é orientar, não punir." />}
      <CampoOutraEmpresa sugestoes={outrasEmpresas} dica={`Preencha só se a situação envolve uma empresa além da ${obra.empresa_nome}.`} />
      {ato && obra.permite_anonimo ? (
        <fieldset>
          <legend className="rotulo">Quem está registrando?</legend>
          <div className="grid grid-cols-2 gap-2">
            {[["nome", nome.split(" ").slice(0, 2).join(" ")], ["anonimo", "Anônimo"]].map(([v, r]) => (
              <label key={v} className="flex min-h-13 cursor-pointer items-center gap-2.5 rounded-lg border-2 border-slate-300 bg-white px-3 font-medium has-checked:border-marinho-900 has-checked:bg-marinho-50">
                <input type="radio" name="identificacao" value={v} checked={anonimo === (v === "anonimo")} onChange={() => setAnonimo(v === "anonimo")} className="size-5 accent-marinho-900" /> {r}
              </label>
            ))}
          </div>
          {anonimo && <p className="mt-2 text-sm text-slate-600">Seu nome não será gravado em lugar nenhum do aplicativo. Evite detalhes no texto que identifiquem você.</p>}
        </fieldset>
      ) : (
        <p className="text-sm text-slate-600">{ato ? "Registro" : "Reconhecimento"} feito por <b className="text-marinho-900">{nome}</b>.</p>
      )}
      {resultado.erro && <Aviso tom="erro">{resultado.erro}</Aviso>}
      <button className={`${ato ? "botao-laranja" : "botao-verde"} min-h-14 w-full text-lg`} disabled={enviando}>
        {enviando && <LoaderCircle size={20} className="animate-spin" aria-hidden />} {enviando ? "Enviando…" : ato ? "Enviar registro" : "Enviar elogio"}
      </button>
    </form>
  );
}

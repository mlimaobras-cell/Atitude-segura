"use client";
import { useState } from "react";
import { Camera, Images, LoaderCircle, X } from "lucide-react";
import { MAX_FOTOS } from "@/lib/dominio";

const LADO_MAXIMO = 1600;
const ALVO = 900 * 1024;

/** Reduz a foto no próprio aparelho: envio rápido mesmo com sinal fraco, e sem dados de localização. */
export async function compactar(arquivo: File): Promise<File> {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  const ctx = tela.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  let saida: Blob | null = null;
  for (const qualidade of [0.75, 0.6, 0.45]) {
    saida = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", qualidade));
    if (saida && saida.size <= ALVO) break;
  }
  if (!saida) throw new Error("compactacao");
  return new File([saida], "foto.jpg", { type: "image/jpeg" });
}

export type Foto = { arquivo: File; url: string };

export function CampoFotos({ fotos, mudar }: { fotos: Foto[]; mudar: React.Dispatch<React.SetStateAction<Foto[]>> }) {
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const lista = [...(e.target.files ?? [])];
    e.target.value = "";
    setErro(lista.length > MAX_FOTOS - fotos.length ? `São permitidas até ${MAX_FOTOS} fotos.` : "");
    setOcupado(true);
    for (const a of lista.slice(0, MAX_FOTOS - fotos.length)) {
      try {
        const arquivo = await compactar(a);
        mudar((f) => [...f, { arquivo, url: URL.createObjectURL(arquivo) }]);
      } catch {
        setErro("Não foi possível ler essa imagem. Tente tirar a foto pelo botão da câmera.");
      }
    }
    setOcupado(false);
  }
  const cheio = fotos.length >= MAX_FOTOS;
  const classe = `botao-claro flex-1 px-3 has-focus-visible:outline-3 has-focus-visible:outline-laranja-400 ${cheio || ocupado ? "pointer-events-none opacity-60" : "cursor-pointer"}`;
  return (
    <div>
      {fotos.length > 0 && (
        <ul className="mb-3 flex gap-3">
          {fotos.map((f, i) => (
            <li key={f.url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={`Foto ${i + 1}`} className="size-24 rounded-lg border border-slate-300 object-cover" />
              <button type="button" aria-label={`Remover foto ${i + 1}`} onClick={() => { URL.revokeObjectURL(f.url); mudar((x) => x.filter((y) => y !== f)); }} className="absolute -top-3 -right-3 grid size-10 place-items-center">
                <span className="grid size-7 place-items-center rounded-full bg-marinho-900 text-white"><X size={16} /></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-3">
        <label className={classe}>{ocupado ? <LoaderCircle size={20} className="animate-spin" aria-hidden /> : <Camera size={20} aria-hidden />} Tirar foto
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={escolher} disabled={cheio || ocupado} /></label>
        <label className={classe}><Images size={20} aria-hidden /> Galeria
          <input type="file" accept="image/*" multiple className="sr-only" onChange={escolher} disabled={cheio || ocupado} /></label>
      </div>
      {erro && <p role="alert" className="mt-2 text-sm font-medium text-vermelho-700">{erro}</p>}
    </div>
  );
}

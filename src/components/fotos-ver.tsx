import { linksDasFotos } from "@/lib/fotos";

export async function GaleriaFotos({ caminhos, legenda }: { caminhos: string[]; legenda: string }) {
  const links = await linksDasFotos(caminhos);
  const visiveis = caminhos.filter((c) => links[c]);
  if (!visiveis.length) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {visiveis.map((c, i) => (
        <li key={c}>
          <a href={links[c]} target="_blank" rel="noreferrer">
            {/* Link temporário e privado: o otimizador de imagens guardaria uma cópia em cache. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={links[c]} alt={`${legenda} ${i + 1}`} loading="lazy" className="aspect-4/3 w-full rounded-lg border border-slate-200 object-cover" />
          </a>
        </li>
      ))}
    </ul>
  );
}

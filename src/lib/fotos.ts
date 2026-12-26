import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { MAX_FOTOS } from "./dominio";
import { clienteServidor, clienteUsuario } from "./supabase/servidor";

const TAMANHO_MAXIMO = 4 * 1024 * 1024;

export const arquivosDoFormulario = (f: FormData) =>
  f.getAll("fotos").filter((x): x is File => x instanceof File && x.size > 0).slice(0, MAX_FOTOS);

/**
 * Guarda fotos já autorizadas por quem chama. A imagem é sempre recriada: isso garante que é mesmo
 * uma foto e apaga metadados (localização, aparelho, data), que poderiam identificar um autor anônimo.
 * Devolve quantas foram salvas.
 */
export async function salvarFotos(
  arquivos: File[],
  alvo: { ato?: string; reconhecimento?: string; tipo: "registro" | "evidencia"; ator?: string },
) {
  const db = clienteServidor();
  let salvas = 0;
  for (const arquivo of arquivos) {
    try {
      if (arquivo.size > TAMANHO_MAXIMO) continue;
      const imagem = await sharp(Buffer.from(await arquivo.arrayBuffer()), { limitInputPixels: 50_000_000 })
        .rotate()
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 76, mozjpeg: true })
        .toBuffer();
      const caminho = `${alvo.ato ?? alvo.reconhecimento}/${randomUUID()}.jpg`;
      const envio = await db.storage.from("fotos").upload(caminho, imagem, { contentType: "image/jpeg" });
      if (envio.error) throw envio.error;
      const vinculo = await db.rpc("vincular_foto", {
        p_ato: (alvo.ato ?? null) as string,
        p_reconhecimento: (alvo.reconhecimento ?? null) as string,
        p_tipo: alvo.tipo,
        p_caminho: caminho,
        p_ator: alvo.ator,
      });
      if (vinculo.error) {
        await db.storage.from("fotos").remove([caminho]);
        throw vinculo.error;
      }
      salvas++;
    } catch (e) {
      // Só o motivo técnico: nada que ligue a foto a quem enviou.
      console.error("Falha ao guardar uma foto:", (e as { message?: string }).message);
    }
  }
  return salvas;
}

/** Links temporários (10 min), gerados com a permissão de quem está vendo. */
export async function linksDasFotos(caminhos: string[]): Promise<Record<string, string>> {
  if (!caminhos.length) return {};
  const db = await clienteUsuario();
  const { data } = await db.storage.from("fotos").createSignedUrls(caminhos, 600);
  return Object.fromEntries((data ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path!, d.signedUrl!]));
}

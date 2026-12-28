import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Atitude Segura",
    short_name: "Atitude Segura",
    description: "Identificar riscos. Reconhecer atitudes. Proteger vidas.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b2545",
    theme_color: "#0b2545",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Registrar ato inseguro", url: "/registrar/ato" },
      { name: "Registrar atitude segura", url: "/registrar/atitude" },
    ],
  };
}

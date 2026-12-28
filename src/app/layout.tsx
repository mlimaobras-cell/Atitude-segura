import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { RegistrarServiceWorker } from "@/components/pwa";
import "./globals.css";

const texto = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--fonte-texto" });
const titulo = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--fonte-titulo" });

export const metadata: Metadata = {
  title: { default: "Atitude Segura", template: "%s · Atitude Segura" },
  description: "Identificar riscos. Reconhecer atitudes. Proteger vidas.",
  applicationName: "Atitude Segura",
  appleWebApp: { capable: true, title: "Atitude Segura", statusBarStyle: "black-translucent" },
  icons: { icon: "/icone-192.png", apple: "/icone-180.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0b2545", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${texto.variable} ${titulo.variable}`}>
      <body className="font-sans">
        {children}
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Nunito, Source_Sans_3 } from "next/font/google";
import { BarraInferior } from "@/components/barra-inferior";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: { default: "Sopes", template: "%s · Sopes" },
  description: "Finanzas personales e inversiones en pesos y dólares.",
  applicationName: "Sopes",
  icons: {
    icon: { url: "/brand/favicon.svg", type: "image/svg+xml" },
    apple: { url: "/brand/apple-icon-180.png", sizes: "180x180" },
  },
  appleWebApp: {
    capable: true,
    title: "Sopes",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0F17",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      className={`dark ${nunito.variable} ${sourceSans.variable} antialiased`}
    >
      <body className="min-h-dvh">
        <main className="mx-auto w-full max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)]">
          {children}
        </main>
        <BarraInferior />
      </body>
    </html>
  );
}

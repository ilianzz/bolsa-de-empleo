import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/lib/sileo";
import SileoToasterWrapper from "@/components/SileoToasterWrapper";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import ConditionalShell from "@/components/conditional-shell/ConditionalShell";
import MotionProvider from "@/components/providers/MotionProvider";
import QueryProvider from "@/components/providers/QueryProvider";
import FastRefreshErrorHandler from "@/components/providers/FastRefreshErrorHandler";

const geistSans = Geist({
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f2ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1b2a" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "Bolsa de Empleo | UniPutumayo",
    template: "%s | Bolsa de Empleo UniPutumayo"
  },
  description:
    "Sistema de seguimiento y bolsa de empleo para egresados del Instituto Tecnológico del Putumayo. Encuentra ofertas laborales, postúlate a convocatorias y conecta con empresas de la región.",
  keywords: ["empleo", "trabajo", "egresados", "Putumayo", "ITP", "convocatorias", "vacantes", "bolsa de empleo"],
  authors: [{ name: "Instituto Tecnológico del Putumayo" }],
  publisher: "UniPutumayo",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://bolsaempleo.itp.edu.co"),
  openGraph: {
    title: "Bolsa de Empleo | UniPutumayo",
    description: "Sistema de bolsa de empleo para egresados del Instituto Tecnológico del Putumayo",
    type: "website",
    locale: "es_CO",
    siteName: "Bolsa de Empleo UniPutumayo",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/img_uniputumayo/logo.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="es" suppressHydrationWarning={true}>
      <head>
        <meta charSet="utf-8" />
      </head>
      <body className={`${geistSans.className} antialiased`} suppressHydrationWarning={true}>
        <SileoToasterWrapper />
        <FastRefreshErrorHandler />
        <QueryProvider>
          <MotionProvider>
              <ThemeProvider>
                <AuthProvider>
                  <ConditionalShell>{children}</ConditionalShell>
                </AuthProvider>
              </ThemeProvider>
          </MotionProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

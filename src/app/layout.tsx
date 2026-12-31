import type { Metadata, Viewport } from "next";
import "@fontsource-variable/sora";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Redcasv · iPhone importados a pedido",
    template: "%s · Redcasv",
  },
  description:
    "iPhone nuevos, los mismos que vende Apple, importados a pedido. Pagas el 50% al pedir y el resto al recibir. Envío incluido a todo Colombia.",
  openGraph: { locale: "es_CO", siteName: "Redcasv" },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

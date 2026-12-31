import type { Metadata, Viewport } from "next";
import "@fontsource-variable/sora";
import "./globals.css";
import { SCRIPT_TEMA } from "@/hooks/tema";

export const metadata: Metadata = {
  title: {
    default: "Redcasv · iPhone importados a pedido",
    template: "%s · Redcasv",
  },
  description:
    "iPhone, Mac e iPad nuevos, los mismos que vende Apple, importados a pedido. Realiza el 50% del pago al confirmar tu pedido y el 50% restante al momento de recibirlo. Envío sin costo a tu ciudad.",
  openGraph: { locale: "es_CO", siteName: "Redcasv" },
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className="h-full" data-tema="oscuro" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

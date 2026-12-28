import { BotonWhatsApp } from "@/components/layout/BotonWhatsApp";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SincronizarTasa } from "@/components/layout/SincronizarTasa";

/** Encabezado, pie y botón de WhatsApp comunes a todas las páginas de la tienda. */
export function MarcoTienda({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SincronizarTasa />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <BotonWhatsApp />
    </>
  );
}

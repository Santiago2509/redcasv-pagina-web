import { BotonWhatsApp } from "@/components/layout/BotonWhatsApp";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PantallaCarga } from "@/components/marca/PantallaCarga";

export default function LayoutTienda({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PantallaCarga />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <BotonWhatsApp />
    </>
  );
}

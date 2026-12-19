import { BotonWhatsApp } from "@/components/layout/BotonWhatsApp";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

export default function LayoutTienda({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <BotonWhatsApp />
    </>
  );
}

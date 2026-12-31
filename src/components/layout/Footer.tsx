import Link from "next/link";
import { Logo } from "@/components/marca/Logo";
import { TIENDA } from "@/config/tienda";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-linea">
      <div className="contenedor grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo className="h-16 w-auto" />
          <p className="mt-5 text-sm leading-relaxed text-niebla">
            Redcasv Import S.A.S. importa directamente equipos de alta gama. Realiza el 50% del pago al confirmar tu pedido y el 50% restante al momento de recibirlo.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-medium text-hueso">Contacto</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-niebla">
            <li>
              <a href={`https://wa.me/${TIENDA.whatsapp}`} className="hover:text-lima">
                WhatsApp {TIENDA.contacto.telefono}
              </a>
            </li>
            <li>
              <a href={`mailto:${TIENDA.contacto.correo}`} className="hover:text-lima">
                {TIENDA.contacto.correo}
              </a>
            </li>
            <li>{TIENDA.contacto.direccion}</li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-medium text-hueso">Información</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-niebla">
            <li><Link href="/#como-comprar" className="hover:text-lima">Cómo comprar</Link></li>
            <li><Link href="/pedido" className="hover:text-lima">Consultar mi pedido</Link></li>
            <li><Link href="/informacion/garantia" className="hover:text-lima">Garantía</Link></li>
            <li><Link href="/informacion/terminos" className="hover:text-lima">Términos y privacidad</Link></li>
          </ul>
        </div>
      </div>
      <div className="contenedor flex flex-col justify-between gap-2 border-t border-linea py-6 text-xs text-niebla md:flex-row">
        <p>© Redcasv Import S.A.S.</p>
        <p>Precios en pesos colombianos con envío incluido a todo el país.</p>
      </div>
    </footer>
  );
}

import { notFound } from "next/navigation";
import { TIENDA } from "@/config/tienda";

const PAGINAS: Record<string, { titulo: string; parrafos: string[] }> = {
  garantia: {
    titulo: "Garantía",
    parrafos: [
      "Todos los equipos que vendemos son nuevos.",
      "Para hacer válida la garantía, el equipo debe registrarse y activarse a nombre de quien lo compra.",
      "Si tienes un problema con tu equipo, escríbenos por WhatsApp con tu código de pedido y te ayudamos.",
      "Pendiente: Redcasv debe confirmar el tiempo de garantía y quién la cubre.",
    ],
  },
  terminos: {
    titulo: "Términos y tratamiento de datos",
    parrafos: [
      `Los pedidos se confirman con un anticipo del ${TIENDA.porcentajeAnticipo * 100}% del valor total. El saldo se paga al recibir el equipo.`,
      `El envío a cualquier ciudad de Colombia está incluido en el precio. Tiempo estimado para equipos bajo pedido: ${TIENDA.entregaBajoPedido}.`,
      "Usamos tus datos personales solo para gestionar tu pedido y la entrega, de acuerdo con la Ley 1581 de 2012. Puedes pedir que los actualicemos o eliminemos escribiendo a " + TIENDA.contacto.correo + ".",
      "Pendiente: Redcasv debe revisar y completar este texto con su asesor legal.",
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(PAGINAS).map((pagina) => ({ pagina }));
}

export default async function PaginaInformacion({ params }: { params: Promise<{ pagina: string }> }) {
  const { pagina } = await params;
  const p = PAGINAS[pagina];
  if (!p) notFound();
  return (
    <article className="contenedor max-w-2xl py-16 md:py-24">
      <h1 className="text-3xl font-extralight tracking-tight md:text-5xl">{p.titulo}</h1>
      <div className="mt-8 space-y-5 text-lg leading-relaxed text-niebla">
        {p.parrafos.map((t) => <p key={t}>{t}</p>)}
      </div>
    </article>
  );
}

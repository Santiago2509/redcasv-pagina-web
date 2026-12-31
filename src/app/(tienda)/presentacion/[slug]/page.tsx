import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaVitrina } from "@/components/vitrina/PaginaVitrina";
import { VITRINAS } from "@/data/vitrinas";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(VITRINAS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const v = VITRINAS[(await params).slug];
  return v ? { title: v.nombre } : {};
}

export default async function Pagina({ params }: { params: Promise<{ slug: string }> }) {
  const vitrina = VITRINAS[(await params).slug];
  if (!vitrina) notFound();
  return <PaginaVitrina vitrina={vitrina} />;
}

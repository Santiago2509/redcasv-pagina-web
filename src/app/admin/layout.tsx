"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SincronizarTasa } from "@/components/layout/SincronizarTasa";
import { Logo } from "@/components/marca/Logo";
import { Boton } from "@/components/ui/Boton";
import { FUENTE_DATOS } from "@/config/tienda";
import { repos } from "@/lib/datos";

const NAV = [
  { href: "/admin", texto: "Resumen" },
  { href: "/admin/productos", texto: "Productos y precios" },
  { href: "/admin/pedidos", texto: "Pedidos" },
];

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const [sesion, setSesion] = useState<boolean | null>(null);
  const [clave, setClave] = useState("");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const pathname = usePathname();

  useEffect(() => {
    repos().auth.sesion().then((s) => setSesion(s.activa));
  }, []);

  if (sesion === null) return <div className="min-h-screen" />;

  if (!sesion) {
    return (
      <div className="grid min-h-screen place-items-center px-5">
        <form
          className="w-full max-w-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await repos().auth.iniciar({ correo, clave });
              setSesion(true);
            } catch (err) {
              setError(err instanceof Error ? err.message : "No se pudo entrar");
            }
          }}
        >
          <Logo className="mx-auto h-20 w-auto" />
          <h1 className="mt-10 text-2xl font-light">Panel de Redcasv</h1>
          {FUENTE_DATOS === "supabase" && (
            <>
              <label htmlFor="correo" className="mt-6 block text-sm text-niebla">Correo</label>
              <input id="correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} className="mt-1.5 w-full rounded-xl border border-linea bg-superficie px-4 py-3" />
            </>
          )}
          <label htmlFor="clave" className="mt-6 block text-sm text-niebla">Clave de administrador</label>
          <input
            id="clave"
            type="password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            autoComplete="current-password"
            className="mt-1.5 w-full rounded-xl border border-linea bg-superficie px-4 py-3 focus:border-turquesa focus:outline-none"
          />
          {error && <p className="mt-2 text-sm text-error" role="alert">{error}</p>}
          <Boton type="submit" className="mt-6 w-full">Entrar</Boton>
          {FUENTE_DATOS === "local" && (
            <p className="mt-4 text-xs leading-relaxed text-niebla">
              Modo local de demostración: la clave se define en NEXT_PUBLIC_ADMIN_PIN. Los cambios se guardan solo en este navegador.
            </p>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen md:grid md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-linea p-5 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0">
        <Link href="/"><Logo variante="compacto" className="h-8 w-auto" /></Link>
        <nav className="mt-8 flex gap-1 overflow-x-auto md:flex-col" aria-label="Panel">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname === n.href ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm whitespace-nowrap ${pathname === n.href ? "bg-superficie-2 text-lima" : "text-niebla hover:text-hueso"}`}
            >
              {n.texto}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={async () => { await repos().auth.cerrar(); setSesion(false); }}
          className="mt-8 hidden text-sm text-niebla hover:text-hueso md:block"
        >
          Cerrar sesión
        </button>
      </aside>
      <SincronizarTasa />
      <main className="min-w-0 p-5 md:p-10">{children}</main>
    </div>
  );
}

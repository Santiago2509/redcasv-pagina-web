"use client";
/**
 * Encabezado de la tienda con mega menú:
 *  - Escritorio: al pasar el mouse (o enfocar con teclado) por una sección se abre un
 *    panel con sus enlaces y el resto de la página se desenfoca. Esc lo cierra.
 *  - Celular: el botón de menú abre una lista a pantalla completa; cada sección
 *    entra a su submenú con un botón para volver.
 */
import Link from "next/link";
import { useTema } from "@/hooks/tema";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/marca/Logo";
import { MENU, type EnlaceMenu, type GrupoMenu, type SeccionMenu } from "@/config/menu";
import { useCarrito } from "@/hooks/datos";

const ESPERA_ABRIR_MS = 140;
const ESPERA_CERRAR_MS = 180;

function Enlace({ e, className, onClick }: { e: EnlaceMenu; className: string; onClick?: () => void }) {
  if (e.externo)
    return (
      <a href={e.href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>
        {e.texto}
      </a>
    );
  return (
    <Link href={e.href} className={className} onClick={onClick}>
      {e.texto}
    </Link>
  );
}

function Grupos({ grupos, alElegir, movil = false }: { grupos: GrupoMenu[]; alElegir: () => void; movil?: boolean }) {
  return (
    <div className={movil ? "flex flex-col gap-9" : "flex gap-14 xl:gap-20"}>
      {grupos.map((g) => (
        <div key={g.titulo} className={g.grande && !movil ? "min-w-56" : ""}>
          <p className="mb-3 text-xs text-niebla">{g.titulo}</p>
          <ul className={g.grande ? "flex flex-col gap-1.5" : "flex flex-col gap-2.5"}>
            {g.enlaces.map((e) => (
              <li key={e.texto + e.href}>
                <Enlace
                  e={e}
                  onClick={alElegir}
                  className={
                    g.grande
                      ? "text-2xl leading-tight font-semibold tracking-tight text-hueso/90 transition-colors hover:text-lima"
                      : "text-sm font-medium text-hueso/75 transition-colors hover:text-lima"
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function Header() {
  const [abierto, setAbierto] = useState<string | null>(null); // panel de escritorio
  const [movil, setMovil] = useState(false); // menú de celular
  const [subMovil, setSubMovil] = useState<SeccionMenu | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [q, setQ] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const { resumen } = useCarrito();
  const unidades = resumen?.unidades ?? 0;
  const temporizador = useRef<number | undefined>(undefined);

  // Cierra todo al cambiar de página (ajuste de estado durante el render).
  const [ruta, setRuta] = useState(pathname);
  if (ruta !== pathname) {
    setRuta(pathname);
    setAbierto(null);
    setMovil(false);
    setSubMovil(null);
    setBuscando(false);
  }

  const programar = (fn: () => void, ms: number) => {
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(fn, ms);
  };
  // Si ya hay un panel abierto, cambiar de sección es inmediato (como en las tiendas de Apple)
  const entrar = (id: string) => (abierto ? (window.clearTimeout(temporizador.current), setAbierto(id)) : programar(() => setAbierto(id), ESPERA_ABRIR_MS));
  const salir = () => programar(() => setAbierto(null), ESPERA_CERRAR_MS);
  const cerrar = () => {
    window.clearTimeout(temporizador.current);
    setAbierto(null);
  };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(null);
        setMovil(false);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.clearTimeout(temporizador.current);
    };
  }, []);

  // Con el menú de celular abierto, la página de atrás no se desplaza
  useEffect(() => {
    if (!movil) return;
    const previo = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previo;
    };
  }, [movil]);

  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/buscar?q=${encodeURIComponent(q.trim())}`);
  };

  const { tema, cambiar: cambiarTema } = useTema();
  const seccion = MENU.find((m) => m.id === abierto);
  const icono = "grid size-10 place-items-center rounded-full text-niebla transition-colors hover:text-hueso";

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-colors ${seccion || movil ? "bg-negro" : "bg-negro/85 backdrop-blur-md"}`}
        onMouseLeave={salir}
        onMouseEnter={() => abierto && window.clearTimeout(temporizador.current)}
      >
        <div className="contenedor flex h-16 items-center gap-6">
          <Link href="/" className="shrink-0" aria-label="Redcasv, ir al inicio" onMouseEnter={salir}>
            <Logo variante="compacto" className="h-8 w-auto md:h-9" />
          </Link>

          <nav className="hidden flex-1 items-center justify-center gap-7 lg:flex xl:gap-9" aria-label="Principal">
            {MENU.map((m) => (
              <Link
                key={m.id}
                href={m.href}
                onMouseEnter={() => entrar(m.id)}
                onFocus={() => setAbierto(m.id)}
                onClick={cerrar}
                aria-expanded={abierto === m.id}
                aria-controls="panel-menu"
                className={`py-5 text-sm transition-colors ${abierto === m.id ? "text-hueso" : "text-niebla hover:text-hueso"}`}
              >
                {m.texto}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 lg:ml-0" onMouseEnter={salir}>
            <button type="button" onClick={() => setBuscando((b) => !b)} className={icono} aria-label="Buscar" aria-expanded={buscando}>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="11" cy="11" r="6.5" />
                <path d="m16 16 4.5 4.5" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => cambiarTema()}
              className={icono}
              aria-label={tema === "claro" ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
              title={tema === "claro" ? "Tema oscuro" : "Tema claro"}
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                {tema === "claro" ? (
                  <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" strokeLinejoin="round" />
                ) : (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
                  </>
                )}
              </svg>
            </button>
            <Link href="/carrito" className={`relative ${icono}`} aria-label={`Carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}`}>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z" strokeLinejoin="round" />
                <path d="M9 7V6a3 3 0 0 1 6 0v1" />
              </svg>
              {unidades > 0 && (
                <span className="absolute top-1 right-0.5 grid min-w-4.5 place-items-center rounded-full bg-lima px-1 text-[0.6875rem] leading-4.5 font-semibold text-tinta">
                  {unidades}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => {
                setMovil((m) => !m);
                setSubMovil(null);
              }}
              className={`${icono} lg:hidden`}
              aria-label="Menú"
              aria-expanded={movil}
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                {movil ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
              </svg>
            </button>
          </div>
        </div>

        {buscando && (
          <form onSubmit={buscar} className="contenedor pb-4" role="search">
            <label htmlFor="busqueda" className="sr-only">
              Buscar productos
            </label>
            <input
              id="busqueda"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Busca un modelo, color o capacidad"
              className="w-full rounded-full border border-linea bg-superficie px-5 py-3 text-base placeholder:text-niebla focus:border-turquesa focus:outline-none"
            />
          </form>
        )}

        {/* Panel del mega menú (escritorio) */}
        <div
          id="panel-menu"
          className={`absolute inset-x-0 top-full hidden overflow-hidden bg-negro transition-[grid-template-rows] duration-300 ease-out lg:grid ${seccion ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          aria-hidden={!seccion}
        >
          <div className="min-h-0">
            {seccion && (
              <div key={seccion.id} className="contenedor animar-menu pt-8 pb-14">
                <Grupos grupos={seccion.grupos} alElegir={cerrar} />
              </div>
            )}
          </div>
        </div>

        <div className="bg-franja h-px opacity-70" />
      </header>

      {/* Fondo desenfocado detrás del panel (fuera del header para cubrir toda la página) */}
      <div
        aria-hidden="true"
        onMouseEnter={cerrar}
        className={`fixed inset-0 z-30 hidden bg-negro/40 backdrop-blur-md transition-opacity duration-300 lg:block ${seccion ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      {/* Menú de celular y tableta */}
      {movil && (
        <nav className="fixed inset-x-0 top-[4.0625rem] bottom-0 z-30 overflow-y-auto bg-negro lg:hidden" aria-label="Principal móvil">
          <div key={subMovil?.id ?? "raiz"} className="contenedor animar-menu pt-6 pb-16">
            {subMovil ? (
              <>
                <button type="button" onClick={() => setSubMovil(null)} className="mb-6 flex items-center gap-1 text-sm text-niebla hover:text-hueso">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 6-6 6 6 6" />
                  </svg>
                  Volver
                </button>
                <Grupos grupos={subMovil.grupos} alElegir={() => setMovil(false)} movil />
              </>
            ) : (
              <ul className="flex flex-col gap-1">
                {MENU.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => setSubMovil(m)}
                      className="flex w-full items-center justify-between py-2 text-left text-3xl font-semibold tracking-tight text-hueso/90"
                    >
                      {m.texto}
                      <svg viewBox="0 0 24 24" className="size-5 text-niebla" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m9 6 6 6-6 6" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </nav>
      )}
    </>
  );
}

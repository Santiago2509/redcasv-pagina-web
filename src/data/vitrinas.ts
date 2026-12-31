/**
 * Páginas de presentación al estilo apple.com (ruta /presentacion/[slug]).
 * Videos y textos tomados de apple.com (iphone-18-pro, iphone-duo, macbook-pro/proled-xdr-display, ipad-mini; dic-2026),
 * traducidos al español. Los videos están en public/vitrina/<slug>/ (mp4 + último cuadro en webp).
 */

export interface Medio {
  /** Nombre del archivo en public/vitrina/<slug>/ sin extensión. */
  video: string;
  /** Repetir en bucle (escenas de foto/video). Si no, se reproduce una vez y queda quieto como en Apple. */
  bucle?: boolean;
  /** Hay versión con el fondo blanco cambiado a negro (<video>-oscuro.mp4) para el tema oscuro. */
  oscuro?: boolean;
}

export type Bloque =
  | { tipo: "portada"; medio: Medio; lema: string; texto: string }
  | { tipo: "medio"; medio: Medio; antetitulo: string; titulo: string; texto: string; enmarcado?: boolean }
  | { tipo: "cifras"; titulo?: string; items: { valor: string; etiqueta: string }[] }
  | { tipo: "galeria"; antetitulo: string; titulo: string; items: (Medio & { titulo: string; texto: string })[] };

export interface Vitrina {
  slug: string;
  nombre: string;
  /** Color de fondo con el que vienen los videos de Apple (Pro Max: negro, Duo: blanco). */
  fondo: "negro" | "blanco";
  /** Producto (slug) del que salen precio y especificaciones. Por defecto, el mismo slug de la presentación. */
  producto?: string;
  /** Tamaños que se venden como productos aparte (MacBook Pro 14″ y 16″): botones de compra para cada uno. */
  modelos?: { slug: string; etiqueta: string }[];
  bloques: Bloque[];
}

export const VITRINAS: Record<string, Vitrina> = {
  "iphone-18-pro-max": {
    slug: "iphone-18-pro-max",
    nombre: "iPhone 18 Pro Max",
    fondo: "negro",
    bloques: [
      {
        tipo: "portada",
        medio: { video: "hero" },
        lema: "Pro, todavía más lejos.",
        texto: "Cámara Fusion de 48 MP con apertura variable, chip A20 Pro y la batería que más dura en un iPhone.",
      },
      {
        tipo: "medio",
        medio: { video: "highlights-colors" },
        antetitulo: "Diseño",
        titulo: "Cuatro colores. Un unibody de aluminio.",
        texto:
          "Negro, Plata, Glaciar y Burdeos, con el vidrio trasero del mismo tono. Unibody de aluminio resistente, Ceramic Shield atrás y Ceramic Shield 2 adelante, con tres veces más resistencia a los rayones que el iPhone 16 Pro.",
      },
      {
        tipo: "cifras",
        items: [
          { valor: "6,9″", etiqueta: "Pantalla Super Retina XDR con ProMotion hasta 120 Hz" },
          { valor: "48 MP", etiqueta: "En las tres cámaras traseras" },
          { valor: "8x", etiqueta: "Zoom con calidad óptica" },
          { valor: "45 h", etiqueta: "De reproducción de video" },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "camera-system" },
        antetitulo: "Cámara Pro",
        titulo: "Apertura variable. Si sabes de fotos, ya sabes.",
        texto:
          "La nueva apertura variable de la cámara principal se ajusta sola según la luz y la profundidad de campo, para que todo, de un retrato espontáneo a un video de cine, se vea en su mejor versión. Y con los controles Pro de la app Cámara también puedes manejar la velocidad de obturación.",
      },
      {
        tipo: "cifras",
        titulo: "Cuatro aperturas, una sola cámara.",
        items: [
          { valor: "ƒ/1.48", etiqueta: "Máxima luz: cerca de 50 % mejor en poca luz, ideal en interiores" },
          { valor: "ƒ/1.8", etiqueta: "Predeterminada: equilibrio entre luz y profundidad" },
          { valor: "ƒ/2.8", etiqueta: "Más profundidad: detalle también al fondo de la escena" },
          { valor: "ƒ/4.0", etiqueta: "Máxima profundidad: efectos como destellos en forma de estrella" },
        ],
      },
      {
        tipo: "galeria",
        antetitulo: "Foto y video",
        titulo: "Control total, de cerca y de lejos.",
        items: [
          {
            video: "8x-zoom",
            bucle: true,
            titulo: "Hasta 8x con calidad óptica",
            texto: "Teleobjetivo Fusion de 48 MP a 100 y 200 mm (4x y 8x), más ultra gran angular de 48 MP para paisajes y macro.",
          },
          {
            video: "pro-video",
            titulo: "Cine, incluso después de grabar",
            texto: "Agrega efectos del modo Cine a un video normal después de grabarlo. ProRes RAW, Apple Log 2 y 4K a 120 cps con Dolby Vision.",
          },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "performance" },
        antetitulo: "Chip A20 Pro",
        titulo: "El chip más potente, ahora con más frescura.",
        texto:
          "CPU de 6 núcleos, Neural Engine doble de 16 núcleos, aceleradores neuronales y 50 % más ancho de banda de memoria para Apple Intelligence. Una cámara de vapor más grande disipa el calor para sostener el rendimiento.",
      },
      {
        tipo: "medio",
        medio: { video: "highlights-chip" },
        enmarcado: true,
        antetitulo: "Juegos",
        titulo: "Rendimiento de consola en el bolsillo.",
        texto: "Gráficos exigentes y partidas largas sin perder fluidez, gracias al A20 Pro refrigerado por vapor.",
      },
      {
        tipo: "medio",
        medio: { video: "battery" },
        antetitulo: "Batería",
        titulo: "La batería que más dura en un iPhone.",
        texto:
          "Hasta 45 horas de video en el iPhone 18 Pro Max. Con un adaptador compatible llega al 50 % en unos 15 minutos, y con solo 5 minutos de carga tienes hasta 7 horas de video.",
      },
    ],
  },

  "iphone-duo": {
    slug: "iphone-duo",
    nombre: "iPhone Duo",
    fondo: "blanco",
    bloques: [
      {
        tipo: "portada",
        medio: { video: "hero", oscuro: true },
        lema: "Hola, hola.",
        texto: "El primer iPhone plegable. Dos pantallas, titanio y chip A20 Pro.",
      },
      {
        tipo: "medio",
        medio: { video: "hero-display", oscuro: true },
        antetitulo: "Diseño plegable",
        titulo: "Un iPhone nuevo se despliega.",
        texto:
          "Abierto, es el iPhone más delgado y con la pantalla más grande de la historia: 50 % más grande que la del iPhone 18 Pro Max. Cerrado, su pantalla exterior tiene más del 90 % del área de la del iPhone 18 Pro. Y cabe en el bolsillo.",
      },
      {
        tipo: "cifras",
        items: [
          { valor: "7,6″", etiqueta: "Pantalla interior plegable, ProMotion hasta 120 Hz" },
          { valor: "5,4″", etiqueta: "Pantalla exterior" },
          { valor: "48 MP", etiqueta: "Sistema de cámaras Dual Fusion" },
          { valor: "44 h", etiqueta: "De video con la pantalla exterior (doble batería)" },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "versatility-hero", oscuro: true },
        antetitulo: "Versatilidad",
        titulo: "iOS reinventado. Se acomoda a todo.",
        texto:
          "Pasa de una pantalla a otra sin cortes. Usa dos apps lado a lado con Split View, inclínalo para ver series en el ángulo perfecto o déjalo de pie para videollamadas sin manos. También funciona con el Apple Pencil (USB‑C).",
      },
      {
        tipo: "galeria",
        antetitulo: "Hecho para durar",
        titulo: "Bonito por fuera. Resistente por dentro.",
        items: [
          { video: "design", oscuro: true, titulo: "Cerrado, compacto", texto: "Cómodo en la mano, con los controles a un lado y más espacio vertical para las apps." },
          {
            video: "highlights-durability", oscuro: true,
            titulo: "Titanio grado 5",
            texto: "Marco y tapa de bisagra de titanio, capa antirrayones en la pantalla interior, Ceramic Shield y resistencia IP68.",
          },
          { video: "highlights-chip", oscuro: true, titulo: "Chip A20 Pro", texto: "Neural Engine doble de 16 núcleos y cámara de vapor para juegos y tareas exigentes." },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "duo-preview", bucle: true },
        enmarcado: true,
        antetitulo: "Cámara",
        titulo: "Tus nuevas funciones favoritas. Sin manos.",
        texto:
          "Con Duo Preview, quien sale en la foto se ve en la pantalla exterior y acomoda la pose. Smart Take dispara cuando todos están listos, Kid Cue atrae la mirada de los niños con animaciones y Duo FaceTime deja que tus amigos se unan a la llamada.",
      },
      {
        tipo: "galeria",
        antetitulo: "Foto y video",
        titulo: "Impresionante en cualquier luz.",
        items: [
          { video: "cinematic-mode", bucle: true, titulo: "Modo Cine", texto: "Desenfoque de fondo que puedes aplicar y ajustar después de grabar." },
          { video: "low-light", bucle: true, titulo: "Video en poca luz", texto: "Videos nítidos de noche o en interiores." },
          { video: "timelapse", bucle: true, titulo: "Time-lapse en 4K", texto: "Más detalle, con Dolby Vision HDR." },
        ],
      },
    ],
  },

  "macbook-pro-proled-xdr": {
    slug: "macbook-pro-proled-xdr",
    nombre: "MacBook Pro ProLED XDR",
    fondo: "negro",
    producto: "macbook-pro-proled-xdr-14",
    modelos: [
      { slug: "macbook-pro-proled-xdr-14", etiqueta: "14″" },
      { slug: "macbook-pro-proled-xdr-16", etiqueta: "16″" },
    ],
    bloques: [
      {
        tipo: "portada",
        medio: { video: "welcome" },
        lema: "Una pantalla hecha realidad.",
        texto: "Pantalla ProLED XDR táctil, Dynamic Island y chips M5 Pro o M5 Max, en el MacBook Pro más avanzado y liviano.",
      },
      {
        tipo: "medio",
        medio: { video: "highlights-proled" },
        antetitulo: "Pantalla ProLED XDR",
        titulo: "La mejor pantalla en un portátil.",
        texto:
          "Color fiel a la realidad, con un brillo y un contraste nunca vistos en un portátil. Bordes más delgados, un sistema de enfriamiento rediseñado y mejor sonido, todo en un diseño más liviano: 1,36 kg el de 14″ y 1,81 kg el de 16″.",
      },
      {
        tipo: "cifras",
        items: [
          { valor: "2000", etiqueta: "Nits de brillo pico en HDR y SDR" },
          { valor: "10M:1", etiqueta: "Relación de contraste" },
          { valor: "24 h", etiqueta: "De batería, conectado o no, con el mismo rendimiento" },
          { valor: "12x", etiqueta: "Más rápido en IA que el M1 Max, con M5 Max" },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "display-tandem" },
        antetitulo: "OLED en tándem",
        titulo: "Dos capas de luz. Negros de verdad.",
        texto:
          "ProLED XDR combina dos capas de píxeles que se iluminan solos. Cada píxel se prende y se apaga por separado, así hay negros profundos junto a luces brillantes, sin los halos de las pantallas con luz de fondo.",
      },
      {
        tipo: "galeria",
        antetitulo: "Para profesionales",
        titulo: "Brillo y color a tu alcance.",
        items: [
          {
            video: "pv-display",
            titulo: "P3 y Adobe RGB",
            texto: "P3 para video HDR y corrección de color; Adobe RGB para diseño y fotografía que van a impresión. Calibrada de fábrica.",
          },
          {
            video: "pv-hero",
            titulo: "Se lee incluso al sol",
            texto: "Hasta 2000 nits en SDR y un recubrimiento antirreflejo. El vidrio nano-texture opcional reduce todavía más los reflejos.",
          },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "touch" },
        antetitulo: "Touch",
        titulo: "Magia con un toque.",
        texto:
          "Por primera vez en un Mac, la pantalla es táctil. Desplázate, pellizca para hacer zoom, gira y dibuja directo en la pantalla, con gestos tan naturales como en el trackpad.",
      },
      {
        tipo: "galeria",
        antetitulo: "Touch en el trabajo",
        titulo: "Un mundo de posibilidades en tus manos.",
        items: [
          {
            video: "highlights-touch",
            titulo: "Música, 3D y código",
            texto: "Mueve faders e instrumentos en Logic Pro, manipula modelos 3D en Blender o prueba tus apps de iOS en Xcode tocando la pantalla.",
          },
          {
            video: "pv-touch",
            titulo: "Dibuja y anota",
            texto: "Haz bocetos y notas directo en la pantalla. Y la cámara estabiliza el video para que no tiemble cuando la tocas.",
          },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "highlights-chip" },
        enmarcado: true,
        antetitulo: "M5 Pro y M5 Max",
        titulo: "Potencia para lo más exigente.",
        texto:
          "M5 Pro, hasta 10,9 veces más rápido que el M1 Pro, para científicos, ingenieros, desarrolladores y creativos. M5 Max, el chip más potente de Apple en un portátil, para efectos 3D, IA y bandas sonoras.",
      },
      {
        tipo: "medio",
        medio: { video: "highlights-ai" },
        antetitulo: "Inteligencia artificial",
        titulo: "Hecho para la IA, de punta a punta.",
        texto:
          "Corre en el propio equipo apps como LM Studio para modelos de lenguaje, Comfy y Draw Things para generar imágenes o Topaz Video para mejorar videos. Con la privacidad y seguridad integradas desde el diseño.",
      },
    ],
  },

  "ipad-mini": {
    slug: "ipad-mini",
    nombre: "iPad mini",
    fondo: "blanco",
    bloques: [
      {
        tipo: "portada",
        medio: { video: "performance-hero", oscuro: true },
        lema: "Mucho más que pequeño.",
        texto: "Pantalla OLED de 8,5″, chip A20 Pro y resistencia al agua, en el iPad más liviano de la historia.",
      },
      {
        tipo: "medio",
        medio: { video: "pv-display", oscuro: true },
        antetitulo: "Diseño",
        titulo: "Fácil de sostener. Imposible de soltar.",
        texto:
          "Es 14 % más delgado y 13 % más liviano que el modelo anterior, perfecto para la maleta o el bolso. Y resiste el polvo, las salpicaduras y los derrames. Viene en Medianoche y Blanco estelar.",
      },
      {
        tipo: "cifras",
        items: [
          { valor: "8,5″", etiqueta: "Pantalla Super Retina XDR con OLED, la más grande de un iPad mini" },
          { valor: "255 g", etiqueta: "El iPad más liviano de la historia" },
          { valor: "2,7x", etiqueta: "GPU más rápida que el modelo anterior" },
          { valor: "50 %", etiqueta: "De carga en unos 30 minutos con un adaptador compatible" },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "display-hero" },
        antetitulo: "Pantalla OLED",
        titulo: "Color y precisión, píxel por píxel.",
        texto:
          "Bordes 24 % más delgados dejan un lienzo de 8,5″ para tus series, fotos, libros y notas. El OLED controla la luz de cada píxel: colores ricos, negros profundos y un contraste impresionante.",
      },
      {
        tipo: "galeria",
        antetitulo: "Hecho para ir a todas partes",
        titulo: "Va a donde vayas.",
        items: [
          {
            video: "highlights-display",
            titulo: "Vidrio nano-texture opcional",
            texto: "Dispersa la luz en vez de reflejarla: menos brillos sin perder contraste ni color, adentro o al aire libre.",
          },
          {
            video: "pv-water-resistance",
            oscuro: true,
            titulo: "Resiste agua y polvo",
            texto: "Salpicaduras, derrames y todo lo que traiga el día. Con Wi‑Fi 7, Bluetooth 6 y 5G opcional con el módem C2.",
          },
        ],
      },
      {
        tipo: "medio",
        medio: { video: "highlights-pencil" },
        antetitulo: "Apple Pencil",
        titulo: "Mucho más que dibujar.",
        texto:
          "Compatible con Apple Pencil Pro y Apple Pencil (USB‑C). Diseña, haz bocetos y toma notas; escribe en cualquier campo de texto y se convierte en letra de imprenta, firma documentos y marca capturas de pantalla.",
      },
      {
        tipo: "medio",
        medio: { video: "creativity" },
        antetitulo: "Chip A20 Pro y creatividad",
        titulo: "Dale vuelo a tu imaginación.",
        texto:
          "CPU hasta 60 % más rápida, GPU hasta 2,7 veces más rápida y el doble de ancho de banda de memoria. Cámara trasera de 12 MP con video 4K, cámara frontal Center Stage en el borde horizontal y el nuevo Acoustic Display: parlantes bajo la pantalla con más bajos y más volumen.",
      },
    ],
  },
};

/** Presentación que corresponde a un producto (por su slug o por uno de sus tamaños). */
export function vitrinaDe(slug: string): Vitrina | undefined {
  return Object.values(VITRINAS).find((v) => v.slug === slug || v.producto === slug || v.modelos?.some((m) => m.slug === slug));
}

/** Enlace público de un producto: su presentación si la tiene; si no, la ficha de compra. */
export function enlaceProducto(slug: string): string {
  const v = vitrinaDe(slug);
  return v ? `/presentacion/${v.slug}` : `/productos/${slug}`;
}

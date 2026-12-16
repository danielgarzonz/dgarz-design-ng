export interface ChangelogRelease {
  version: string;
  date: string; // YYYY-MM-DD — vacío mientras la versión no esté publicada
  unreleased?: boolean;
  summary: string;
  highlights: string[];
}

// Mantén esto sincronizado con /CHANGELOG.md en la raíz del repo —
// esa es la fuente que lee npm; esta es la que lee la web.
export const CHANGELOG: ChangelogRelease[] = [
  {
    version: "1.4.1",
    date: "2026-12-16",
    summary: "El paquete enlaza a la documentación en lugar del repositorio.",
    highlights: [
      "La página del paquete en npm apunta a la documentación",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-12-16",
    summary: "Nueva identidad con un solo azul y dos tipografías, botón secundario, alertas más completas y menos clases para lo que ya es por defecto.",
    highlights: [
      "Un solo azul, #3B5FE6, como color primario; el botón secundario (dg-btn-secondary) es negro",
      "Satoshi como tipografía general, también en los títulos; el nombre, dgarzDesign™, en Gambetta y Satoshi",
      "Alertas: el botón principal toma el color del estado y Cancelar un tono suave del mismo; más aire entre icono, título y mensaje",
      "Alertas en ocho posiciones con dg-pos-*: arriba, abajo, a los lados y en las cuatro esquinas",
      "Cierre automático con data-dg-timer y barra de tiempo (.dg-modal-timer), y lista de errores (.dg-modal-errors)",
      "Header de modales y drawers sin fondo gris, con el título a la izquierda; el footer flotante conserva su fondo",
      "Tres tamaños de modal: chico (una columna), mediano (dos) y pantalla completa; dg-modal-lg y -xl quedan obsoletas",
      "Las tablas siguen el estilo de esquinas, como el resto del sistema",
      "Mensajes de campo que se ocultan sin dejar hueco (.is-collapsed) y se abren animados",
      "Bordes grises neutros: dg-border-subtle y dg-border-strong",
      "El popover ya no se descentra mientras entra",
      "Documentación: la opción por defecto se muestra primero y sin clase; títulos de sección más cortos",
      "Colores de estado más claros en modo oscuro, con texto oscuro encima, para que se lean mejor",
      "El paquete se puede importar en el servidor (SSR en Next.js, Nuxt o Astro) sin el error «document is not defined»",
      "El acordeón con bordes arriba alinea la pregunta con su respuesta",
      "El título del carrusel acepta cualquier nivel de encabezado (h2, h3 o h4)",
      "Portada nueva: tarjetas blancas redondeadas, cifras en un panel azul y botones para probar las esquinas y el modo oscuro junto a los componentes",
      "Nueva página Tema: modo oscuro, seguir al sistema, estilo de esquinas, tema en una sola parte y tus propios valores",
      "Grid & Layout y Flex reorganizados: cuándo usar cada uno, contenedor e hijos, CSS Grid y ejemplos responsive",
      "Color: jerarquía del texto y gráfico de colores de texto por bloques (neutros, intensos y sutiles)",
      "Documentación más accesible: títulos de sección como encabezados reales y enlaces subrayados",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-12-10",
    summary: "Formularios completos, un solo estilo de esquinas para todo el sistema, tipografía suiza y bordes sutiles por defecto, alertas de estado y color accesible.",
    highlights: [
      "Formularios: rango de fechas, selector de hora, número con − / +, opciones en tarjeta, código de verificación, contador, área de texto que crece, etiquetas libres y valoración con estrellas",
      "Estructura de formularios: grupos con título, obligatorio y opcional, etiqueta a la izquierda",
      "Los formularios envían todo lo que muestran: archivos de la zona de archivos, fechas obligatorias, dgarz-input y dgarz-button (type=\"submit\" y \"reset\")",
      "Calendario con teclado completo y en el idioma de la página (español e inglés incluidos, dgarz.setDatepickerText para otros)",
      "Subida real de archivos con el evento dg:file-added",
      "Estilo de esquinas general: semi por defecto (10px), redondeado o recto con data-radius, igual en todos los componentes, y un botón para cambiarlo como el modo oscuro (data-dg-radius-toggle, dgarz.setRadius)",
      "Alertas de estado al estilo SweetAlert con dgAlert, dgConfirm y dgPrompt, con el pie integrado en el modal",
      "Switch, checkbox y radio rediseñados, que toman el fondo sobre el que están (--dg-control-bg)",
      "Tipografía suiza (Geist) en títulos, bordes sutiles, tablas rectas y acento azul acero",
      "Contraste WCAG AA en todos los pares de color, sin zoom al enfocar un campo en iPhone",
      "Accesibilidad: combobox con el patrón ARIA, Escape cierra primero lo más interno, tooltip que conserva aria-describedby y lightbox con foco controlado",
      "Tablas que ordenan números como 1.234.567, fechas DD/MM/AAAA y texto de forma natural",
      "Clases duplicadas marcadas como obsoletas, con su reemplazo en dist/deprecated-classes.json",
      "Documentación: el código de cada ejemplo es el mismo que se ve en la página",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-11-09",
    summary: "Capas de cascada, escalas completas con versiones responsivas y el nuevo core de componentes, sin romper nada de 1.1.0.",
    highlights: [
      "Capas de cascada (@layer): tu CSS siempre gana sin !important, y las utilidades siempre ganan a los componentes",
      "Escalas completas: margen, padding, tamaños, posición y grid en todos sus pasos, con versiones dg-md-, dg-lg- y dg-xl- (2 836 clases)",
      "Core de componentes Stencil en dgarz-design/core; la raíz del paquete sigue entregando el JS clásico, así que actualizar no rompe nada",
      "Formularios: datepicker, combobox con búsqueda y tags, dropzone de archivos, máscaras de input y toggle de contraseña",
      "Bloques: pricing, features, testimonios, timeline, FAQ con búsqueda y galería con lightbox",
      "Glass opcional, dock flotante, drawers superior e inferior, carrusel con foco y modales con revelado circular y glow",
      "Corregido: el tooltip solo con CSS ya no muestra una segunda burbuja",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-06-24",
    summary: "Actualizaciones de modales y fondos.",
    highlights: [
      "Fondo glass en modales (blur + saturación) con variante sólida .is-solid",
      "Posicionamiento de modales: top, bottom, left, right, con animaciones de entrada y salida direccionales",
      "Nuevos tamaños de modal (sm, lg, xl, full) y modal tipo barra/snackbar",
      "Modal de confirmación centrado con icono (dgConfirm / dgAlert / dgPrompt)",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-06-05",
    summary: "Lanzamiento inicial: todo lo necesario para construir una web completa.",
    highlights: [
      "Core: tokens de diseño, reset, tipografía editorial, grid de 12 columnas, utilidades",
      "Más de 20 componentes: botones, forms, cards, badges, alerts, tablas, navbar, tabs, dropdown, modal, tooltip…",
      "App Pack: sidebar, drawer, accordion, steps, skeleton, empty states, stat cards",
      "Capa de comportamiento dgarz.js — accesible, sin dependencias — y theming claro/oscuro nativo",
    ],
  },
];

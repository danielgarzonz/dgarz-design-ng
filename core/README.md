# dgarz design

Framework CSS monocromo, sin dependencias, con modo oscuro nativo, capas de cascada y escalas completas. Un CSS y un JS opcional: sin build obligatorio.

- Doce grises y un azul. Todo combina.
- Modo oscuro y estilo de esquinas con un atributo en `<html>`.
- Vive en capas de cascada (`@layer`): tu CSS gana sin `!important`.
- Todo lleva el prefijo `dg-` y convive con cualquier otro CSS.
- 49 KB gzip el CSS completo; el CI falla si se pasa.

## Instalación

### CDN

```html
<!-- Fuente: Satoshi (sin ella se usa la del sistema) -->
<link href="https://api.fontshare.com/v2/css?f[]=satoshi@1&display=swap" rel="stylesheet">

<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/dgarz-design@1/dist/dgarz.full.min.css">
<script src="https://cdn.jsdelivr.net/npm/dgarz-design@1/dist/dgarz.min.js" defer></script>

<button class="dg-btn">Guardar</button>
```

### npm

```bash
npm install dgarz-design
```

```js
import "dgarz-design/full/min"; // el CSS completo
import "dgarz-design";          // el JS opcional; se inicializa solo
```

Con React, Vue o Angular las clases son las mismas. El tema, los modales y los toasts funcionan solos; tabs, acordeones, menús y el resto de piezas se conectan con `init()` después de pintar. Puedes llamarlo varias veces: cada pieza se conecta una sola vez.

```js
import { init } from "dgarz-design";

useEffect(() => { init(); }, []);   // React
onMounted(() => { init(); });       // Vue
ngAfterViewInit() { init(); }       // Angular
```

En el servidor (SSR en Next.js, Nuxt o Astro) importar el paquete no hace nada; se activa en el navegador.

En Angular, el CSS va en `angular.json`:

```json
"styles": ["node_modules/dgarz-design/dist/dgarz.full.min.css"]
```

## Archivos

| Import | Archivo | Contenido |
| --- | --- | --- |
| `dgarz-design/full` · `/full/min` | `dist/dgarz.full(.min).css` | Todo el CSS: base, componentes y app pack |
| `dgarz-design/css` · `/css/min` | `dist/dgarz(.min).css` | Base y componentes |
| `dgarz-design/app` · `/app/min` | `dist/dgarz-app(.min).css` | App pack: sidebar, drawer, acordeón, pasos… |
| `dgarz-design` | `dist/dgarz.esm.js` | JS como módulo ES (`import`) |
| `dgarz-design/js` · `/js/min` | `dist/dgarz(.min).js` | JS para `<script>` |
| `dgarz-design/icons` | `dist/dgarz-icons.svg` | Sprite de iconos |
| `dgarz-design/tokens` | `dist/tokens.css` | Tokens `--dgarz-*` de los Web Components |
| `dgarz-design/core` | `dist/index.mjs` | Web Components: `<dgarz-button>`, `<dgarz-input>` |
| `dgarz-design/hydrate` | `dist/hydrate` | Render en servidor de los Web Components |

Solo estas rutas son públicas. Una ruta interna como `dgarz-design/dist/…` falla en los bundlers que respetan `exports` (Vite, webpack, Node).

## Tema

```html
<html data-theme="dark" data-radius="full">
```

- `data-theme="dark"`: modo oscuro. Un botón con `data-dg-theme-toggle` lo alterna y lo recuerda.
- `data-radius`: estilo de esquinas. Por defecto, sin atributo, semi; `full` redondo; `none` recto.
- Los dos funcionan también en cualquier contenedor.

Para tus propios valores, sobrescribe los tokens después de cargar el framework:

```css
:root {
  --dg-primary: #0f766e;
  --dg-on-primary: #ffffff;
}
[data-theme="dark"] {
  --dg-primary: #2dd4bf;
  --dg-on-primary: #0d0d0d;
}
```

## Web Components

`dgarz-design/core` registra `<dgarz-button>` y `<dgarz-input>`, hechos con Stencil y Shadow DOM, con sus propios tokens `--dgarz-*`.

```js
import "dgarz-design/tokens";
import "dgarz-design/core";
```

```html
<dgarz-button>Continuar</dgarz-button>
<dgarz-button variant="secondary">Cancelar</dgarz-button>
<dgarz-input label="Correo" type="email"></dgarz-input>
```

Los paquetes con componentes para React, Vue y Angular están en desarrollo.

## Cambios

Cada versión, con lo que cambia y cómo migrar, en el [changelog de la documentación](https://dgarz-design.vercel.app/getting-started/changelog).

## Licencia

[MIT](./LICENSE).

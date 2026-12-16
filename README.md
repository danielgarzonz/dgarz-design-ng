# dgarz design

Framework CSS monocromo, sin dependencias, con modo oscuro nativo, capas de cascada y escalas completas. El paquete es **`dgarz-design`**; cómo instalarlo y usarlo está en su [README](./core/README.md).

```bash
npm install dgarz-design
```

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `core/` | El paquete `dgarz-design`: SCSS, JS, tokens y Web Components (Stencil) |
| `docs/` | La documentación (Astro) |
| `packages/` | Adaptadores de React, Vue y Angular, en desarrollo y sin publicar |

## Desarrollo

Requisitos: Node.js >=22.12 y npm >=10.

```bash
npm install
npm run build        # Core y adaptadores
npm test             # Vitest y Testing Library
npm run dev:docs     # documentación en local
npm run ci           # todo lo que comprueba el CI
```

`npm run ci` compila el core, pasa los tests y el presupuesto de tamaño, verifica el paquete instalado, la hidratación, glass, botones y formularios en el navegador, compila la documentación y comprueba que cada clase y cada ejemplo existan. Para las verificaciones en el navegador, instala Chromium una vez: `npx playwright install chromium --only-shell`.

Otras órdenes:

```bash
npm run typecheck          # TypeScript del core
npm run storybook          # catálogo de los Web Components, puerto 6006
npm run verify:wrappers    # adaptadores instalados en un consumidor limpio
npm run verify:next-hydrate # consumidor Next.js App Router con DSD
npm run verify:forms:all   # formularios en Chromium, Firefox y WebKit
```

Más detalle en [CONTRIBUTING.md](./CONTRIBUTING.md) y [ARCHITECTURE.md](./ARCHITECTURE.md). Los cambios de cada versión, en el [CHANGELOG](./CHANGELOG.md).

## Licencia

[MIT](./LICENSE).

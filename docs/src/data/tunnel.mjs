// Home page tunnel: the tiles, where each one sits and how it is blurred.
// Shared by src/pages/index.astro and scripts/render-tunnel.mjs, so the
// images rendered by the script match the tile they are drawn on.

// Screenshots in public/showcase/ (without .webp). "fill" is a tile in the
// brand gradient.
export const tiles = [
  "heroes/velaro", "01-estudio", "heroes/atelier", "heroes/lumo", "04-panel", "heroes/vano",
  "heroes/agencia", "05-revista", "heroes/orla", "heroes/altera", "02-evento", "heroes/butaca",
  "heroes/estudio", "03-tienda", "heroes/halden", "06-cuaderno", "heroes/poster",
  "fill", "fill", "fill",
];

export const tunnelSeconds = 24;

// Tile shape and its largest CSS width (see .lp-fly in index.astro).
export function shape(name) {
  if (name === "fill") return { kind: "fill", aspect: 4 / 3, cssWidth: 210 };
  if (/^0\d/.test(name)) return { kind: "tall", aspect: 3 / 4, cssWidth: 180 };
  return { kind: "wide", aspect: 16 / 10, cssWidth: 340 };
}

// Tiles spread on an ellipse by the golden angle.
export function direction(index) {
  const angle = (index * 137.508 * Math.PI) / 180;
  return { cos: Math.cos(angle), sin: Math.sin(angle) };
}

// Zoom blur: a tile is smeared along its line from the center, so side tiles
// streak sideways and top/bottom ones up and down. Sigma in CSS pixels of the
// tile, for the soft (far) and strong (close) image.
export const strength = { soft: 9, strong: 26 };
export function sigma(index, level) {
  const { cos, sin } = direction(index);
  const k = strength[level];
  // A third of the blur goes across the streak too, so the lines stay soft.
  return { x: k * (0.33 + 0.67 * Math.abs(cos)), y: k * (0.33 + 0.67 * Math.abs(sin)) };
}

// Room around each image for the streak to fade out, as a share of the tile
// (3 sigma of the strong blur). The page insets both layers by this much.
export function margin(index) {
  const { cssWidth, aspect } = shape(tiles[index]);
  const s = sigma(index, "strong");
  return { x: (3 * s.x) / cssWidth, y: (3 * s.y) / (cssWidth / aspect) };
}

export const tileImage = (index, level) => `/showcase/tunnel/${String(index).padStart(2, "0")}-${level}.webp`;

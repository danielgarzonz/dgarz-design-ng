// Renders the blurred images of the home page tunnel to WebP.
//
//   node docs/scripts/render-tunnel.mjs
//
// For each tile of src/data/tunnel.mjs it writes a soft and a strong zoom
// blur, smeared along the tile's line from the center, with transparent room
// around it for the streak to fade out. The page only fades between the two,
// so no filter runs in the browser.
// Run it again after changing the tiles, their order or the blur strength.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { tiles, shape, sigma, margin, tileImage } from "../src/data/tunnel.mjs";

const publicDir = fileURLToPath(new URL("../public", import.meta.url));
const width = 400; // px of the tile itself; blurred images need little detail
const brand = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b1bff5"/><stop offset=".45" stop-color="#3b5fe6"/><stop offset="1" stop-color="#0d0d0d"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/></svg>`;

// Gaussian blur with a different sigma per axis: squeeze the axis that blurs
// more, blur with the smaller sigma, stretch back.
async function blurAxes(input, w, h, sx, sy, channels) {
  const s = Math.max(0.3, Math.min(sx, sy));
  const small = { width: Math.max(2, Math.round((w * s) / sx)), height: Math.max(2, Math.round((h * s) / sy)) };
  // A one-channel image comes out as three unless asked to stay grey.
  const keep = (img) => (channels === 1 ? img.toColourspace("b-w").extractChannel(0) : img);
  const reduced = await keep(sharp(input, { raw: { width: w, height: h, channels } })
    .resize({ ...small, fit: "fill" }).blur(s)).raw().toBuffer();
  return keep(sharp(reduced, { raw: { ...small, channels } })
    .resize({ width: w, height: h, fit: "fill", kernel: "mitchell" })).raw().toBuffer();
}

await mkdir(`${publicDir}/showcase/tunnel`, { recursive: true });
for (const [index, name] of tiles.entries()) {
  const { aspect, cssWidth } = shape(name);
  const height = Math.round(width / aspect);
  const source = name === "fill" ? Buffer.from(brand) : `${publicDir}/showcase/${name}.webp`;
  const base = await sharp(source).resize({ width, height, fit: "cover", position: "top" }).removeAlpha().toBuffer();
  const room = margin(index);
  const pad = { left: Math.ceil(room.x * width), right: Math.ceil(room.x * width), top: Math.ceil(room.y * height), bottom: Math.ceil(room.y * height) };
  const W = width + pad.left + pad.right, H = height + pad.top + pad.bottom;
  // Colour: edges copied outward so the streak keeps the tile's colour.
  // Alpha: the tile's rectangle, blurred the same way, fades the streak out.
  const color = await sharp(base).extend({ ...pad, extendWith: "copy" }).raw().toBuffer();
  const mask = await sharp({ create: { width, height, channels: 3, background: "#fff" } })
    .extend({ ...pad, background: "#000" }).toColourspace("b-w").extractChannel(0).raw().toBuffer();
  for (const level of ["soft", "strong"]) {
    const s = sigma(index, level);
    const sx = (s.x * width) / cssWidth, sy = (s.y * width) / cssWidth;
    const rgb = await blurAxes(color, W, H, sx, sy, 3);
    const alpha = await blurAxes(mask, W, H, sx, sy, 1);
    const out = `${publicDir}${tileImage(index, level)}`;
    await sharp(rgb, { raw: { width: W, height: H, channels: 3 } })
      .joinChannel(alpha, { raw: { width: W, height: H, channels: 1 } })
      .webp({ quality: 72, alphaQuality: 80 }).toFile(out);
  }
  console.log(`${String(index).padStart(2, "0")} ${name}`);
}

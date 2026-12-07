// Exporta los íconos PNG de la PWA desde los SVG de public/brand (uso: node scripts/brand/iconos.mjs)
import sharp from "sharp";

const DIR = "public/brand";

/** @type {[svg: string, png: string, lado: number][]} */
const iconos = [
  ["app-icon", "app-icon-192", 192],
  ["app-icon", "app-icon-512", 512],
  ["app-icon-maskable", "app-icon-maskable-192", 192],
  ["app-icon-maskable", "app-icon-maskable-512", 512],
  // iOS recorta las esquinas solo: usa la versión sin bordes redondeados.
  ["app-icon-maskable", "apple-icon-180", 180],
];

for (const [svg, png, lado] of iconos) {
  await sharp(`${DIR}/${svg}.svg`, { density: 144 })
    .resize(lado, lado)
    .png({ compressionLevel: 9 })
    .toFile(`${DIR}/${png}.png`);
}

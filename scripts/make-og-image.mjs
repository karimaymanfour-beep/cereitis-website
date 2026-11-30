// Regenerates public/og-default.png (the social-media card used when a page has no image).
// Run with: npm run og-image   (re-run after changing the logo, colours or tagline)
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const W = 1200;
const H = 630;
const cream = '#F4F1EA';
const navy = '#13213A';
const ochre = '#B8873B';
const tagline = 'Risk, research and analysis on Egypt, MENA and Europe';

const logo = await sharp(await readFile(new URL('../public/brand/ceteris-logo-primary.svg', import.meta.url)), { density: 300 })
  .resize({ width: 720 })
  .png()
  .toBuffer();
const { height: logoH = 0 } = await sharp(logo).metadata();

const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect x="0" y="${H - 14}" width="${W}" height="14" fill="${navy}"/>
  <rect x="96" y="${H - 14 - 6}" width="80" height="6" fill="${ochre}"/>
  <text x="96" y="${H - 92}" font-family="Inter, sans-serif" font-size="30" fill="${navy}">${tagline}</text>
</svg>`);

await sharp({ create: { width: W, height: H, channels: 3, background: cream } })
  .composite([
    { input: logo, left: 84, top: Math.round((H - logoH) / 2) - 50 },
    { input: overlay, left: 0, top: 0 },
  ])
  .png()
  .toFile(new URL('../public/og-default.png', import.meta.url).pathname);

console.log('Wrote public/og-default.png');

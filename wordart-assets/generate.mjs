import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require(process.env.WORDART_CANVAS_MODULE || '@napi-rs/canvas');
const directory = dirname(fileURLToPath(import.meta.url));
const page = await readFile(join(directory, '../wordart.html'), 'utf8');
const fontPath = process.env.WORDART_FONT || '/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf';
if (existsSync(fontPath)) GlobalFonts.registerFromPath(fontPath, 'Times New Roman');

// Execute the page's actual renderer, stopping before its UI event bindings.
// Artwork and effects come from wordart.html; there is no second drawing implementation.
const marker = 'styles.forEach((style,i)=>{';
const script = page.match(/<script>([\s\S]*?)<\/script>/)[1];
if (!script.includes(marker)) throw new Error('WordArt renderer entry point has changed.');
const context = vm.createContext({
  console,
  document: {
    createElement(type) {
      if (type !== 'canvas') throw new Error(`Unexpected element: ${type}`);
      return createCanvas(1, 1);
    },
  },
});
vm.runInContext(script.replace(marker, `globalThis.artworkRenderer={render,styles};return;${marker}`), context);
const { render, styles } = context.artworkRenderer;
const style = styles.find(item => item.name === '彩虹拱門');

// These settings were selected and checked in the running tool before export.
const settings = { size: 240, pixel: 2, depth: 8, bend: 35, font: 'serif' };
const wordmark = render('WordArt', style, settings);
const monogram = render('W', style, settings);
await writeFile(join(directory, 'wordart-source.png'), wordmark.toBuffer('image/png'));
await writeFile(join(directory, 'monogram-source.png'), monogram.toBuffer('image/png'));

const og = createCanvas(1200, 630);
const ogContext = og.getContext('2d');
ogContext.fillStyle = '#ffffff';
ogContext.fillRect(0, 0, og.width, og.height);
ogContext.imageSmoothingEnabled = false;
if (wordmark.width > 1080 || wordmark.height > 450) throw new Error('Wordmark exceeds the OG safe area.');
ogContext.drawImage(wordmark, Math.floor((og.width - wordmark.width) / 2), Math.floor((og.height - wordmark.height) / 2));
const ogBuffer = og.toBuffer('image/png');
await writeFile(join(directory, 'og.png'), ogBuffer);

function icon(size, background = null) {
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, size, size); }
  const margin = Math.max(1, Math.round(size * 0.06));
  const scale = (size - margin * 2) / Math.max(monogram.width, monogram.height);
  const width = Math.round(monogram.width * scale), height = Math.round(monogram.height * scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(monogram, Math.floor((size - width) / 2), Math.floor((size - height) / 2), width, height);
  return c.toBuffer('image/png');
}
for (const size of [16, 32, 48, 512]) await writeFile(join(directory, `favicon-${size}.png`), icon(size));
await writeFile(join(directory, 'apple-touch-icon.png'), icon(180, '#ffffff'));

const sizes = [16, 32, 48, 256];
const images = sizes.map(size => icon(size));
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((size, i) => {
  const at = 6 + i * 16;
  header[at] = header[at + 1] = size === 256 ? 0 : size;
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(images[i].length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += images[i].length;
});
await writeFile(join(directory, 'favicon.ico'), Buffer.concat([header, ...images]));
await writeFile(join(directory, 'source-settings.json'), JSON.stringify({
  tool: '../wordart.html',
  style: style.name,
  settings,
  images: [
    { text: 'WordArt', file: 'wordart-source.png', width: wordmark.width, height: wordmark.height },
    { text: 'W', file: 'monogram-source.png', width: monogram.width, height: monogram.height },
  ],
  og: { width: 1200, height: 630, background: '#ffffff', extraText: false },
}, null, 2) + '\n');
console.log(JSON.stringify({
  wordmark: [wordmark.width, wordmark.height],
  monogram: [monogram.width, monogram.height],
  og: [1200, 630],
  ogHash: createHash('sha256').update(ogBuffer).digest('hex').slice(0, 12),
}));

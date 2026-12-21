#!/usr/bin/env node
// Prepara le foto della pagina /2026 (una foto al giorno).
//
//   npm run anno -- <cartella-con-gli-originali>
//
// Gli originali NON vanno nel repo: restano sul tuo computer. Lo script
// scrive solo i derivati già ottimizzati:
//
//   public/2026/griglia.avif|webp  un'unica immagine con le 365 miniature
//                                  (sprite): una sola richiesta per tutta la griglia
//   public/2026/f/001.webp ...     la "cartolina" di ogni giorno, caricata
//                                  solo quando ci passi sopra
//   src/data/anno-2026.json        indice: quali giorni ci sono, proporzioni,
//                                  didascalie
//
// Nomi dei file: 2026-03-14.jpg (data) oppure 073.jpg (giorno dell'anno).
// Didascalie facoltative: didascalie.json nella stessa cartella,
// es. { "2026-03-14": "Pi greco day", "073": "..." }.
// HEIC dell'iPhone: esportali prima in JPEG (sharp non legge HEVC).

import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const YEAR = 2026;
const DAYS = 365;
const TILE = 64;          // lato miniatura nello sprite, in pixel reali
const SPRITE_COLS = 20;   // 20 x 19 = 380 caselle
const CARD = 560;         // lato lungo della cartolina, in pixel reali
const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', String(YEAR));
const DATA = path.join(ROOT, 'src', 'data', `anno-${YEAR}.json`);

const src = process.argv[2];
if (!src) {
  console.error('Uso: npm run anno -- <cartella-con-gli-originali>');
  process.exit(1);
}

const dayOfYear = (m, d) =>
  Math.round((Date.UTC(YEAR, m - 1, d) - Date.UTC(YEAR, 0, 1)) / 864e5) + 1;

function dayFromName(name) {
  const date = name.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (date) return Number(date[1]) === YEAR ? dayOfYear(+date[2], +date[3]) : null;
  const n = name.match(/^(\d{1,3})(?!\d)/);
  return n ? Number(n[1]) : null;
}

const files = (await readdir(src)).filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f));
let captions = {};
try {
  const raw = JSON.parse(await readFile(path.join(src, 'didascalie.json'), 'utf8'));
  for (const [k, v] of Object.entries(raw)) {
    const d = dayFromName(k);
    if (d) captions[d] = v;
  }
} catch {}

const byDay = new Map();
for (const f of files.sort()) {
  const d = dayFromName(f);
  if (!d || d < 1 || d > DAYS) { console.warn(`  salto ${f}: giorno non riconosciuto`); continue; }
  if (byDay.has(d)) { console.warn(`  salto ${f}: il giorno ${d} ha già ${byDay.get(d)}`); continue; }
  byDay.set(d, f);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(path.join(OUT, 'f'), { recursive: true });

const rows = Math.ceil(DAYS / SPRITE_COLS);
const composites = [];
const days = [];
let cardBytes = 0;

for (const [d, f] of [...byDay].sort((a, b) => a[0] - b[0])) {
  // rotate() senza argomenti applica l'orientamento EXIF, poi i metadati
  // (posizione GPS compresa) vengono scartati: non finiscono online.
  const img = sharp(path.join(src, f)).rotate();
  const tile = await img.clone()
    .resize(TILE, TILE, { fit: 'cover', position: sharp.strategy.attention })
    .removeAlpha().raw().toBuffer();
  const i = d - 1;
  composites.push({
    input: tile, raw: { width: TILE, height: TILE, channels: 3 },
    left: (i % SPRITE_COLS) * TILE, top: Math.floor(i / SPRITE_COLS) * TILE,
  });

  const { data, info } = await img.clone()
    .resize(CARD, CARD, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 74, effort: 6, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
  await writeFile(path.join(OUT, 'f', `${String(d).padStart(3, '0')}.webp`), data);
  cardBytes += data.length;
  days.push({ d, w: info.width, h: info.height, ...(captions[d] ? { c: captions[d] } : {}) });
}

const sprite = sharp({
  create: { width: SPRITE_COLS * TILE, height: rows * TILE, channels: 3, background: '#1e1d4a' },
}).composite(composites);
const avif = await sprite.clone().avif({ quality: 52, effort: 7 }).toBuffer();
const webp = await sprite.clone().webp({ quality: 72, effort: 6 }).toBuffer();
await writeFile(path.join(OUT, 'griglia.avif'), avif);
await writeFile(path.join(OUT, 'griglia.webp'), webp);

const version = createHash('sha1').update(avif).update(JSON.stringify(days)).digest('hex').slice(0, 8);
await writeFile(DATA, JSON.stringify({ year: YEAR, tile: TILE, cols: SPRITE_COLS, rows, version, days }) + '\n');

const kb = (b) => `${(b / 1024).toFixed(0)} KB`;
console.log(`\n${days.length}/${DAYS} giorni`);
console.log(`griglia: ${kb(avif.length)} avif, ${kb(webp.length)} webp  (è il peso al caricamento)`);
console.log(`cartoline: ${kb(cardBytes)} in tutto, ${kb(cardBytes / Math.max(days.length, 1))} in media (solo su richiesta)`);

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { sealSvg } from './monogram';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// Gli stessi colori di tokens.css, in esadecimale: satori non legge oklch()
const VIOLET = '#272a71';
const INK = '#e7f4ff';
const PALE = '#bad9ef';
const POP = '#f2cf3b';

const themes = {
  violet: { bg: VIOLET, ink: INK, sub: PALE, stamp: POP, letters: VIOLET },
  pale: { bg: PALE, ink: VIOLET, sub: VIOLET, stamp: POP, letters: VIOLET },
  yellow: { bg: POP, ink: VIOLET, sub: VIOLET, stamp: VIOLET, letters: POP },
};

export interface OgCard {
  title: string;
  subtitle: string;
  theme?: keyof typeof themes;
}

const root = process.cwd();
const fonts = Promise.all([
  readFile(resolve(root, 'src/assets/fonts/Bajern.woff')),
  readFile(resolve(root, 'node_modules/@fontsource/inter/files/inter-latin-500-normal.woff')),
  readFile(resolve(root, 'node_modules/@fontsource/inter/files/inter-latin-600-normal.woff')),
]);

// Bajern ha solo lettere e poca punteggiatura: con cifre o accenti
// l'intero titolo passa a Inter, invece di mescolare due font.
const BAJERN_ONLY = /^[A-Za-z !,\-.?–—‘’“”]+$/;

// Tutto sta nel quadrato centrale di 630 px: molte chat ritagliano lì
const MAX_WIDTH = 580;
const MAX_HEIGHT = 325;

/** Divide il titolo in righe equilibrate e trova il corpo più grande che ci sta */
function fitTitle(title: string, charWidth: number, lineHeight: number) {
  const words = title.trim().split(/\s+/);
  let best = { size: 0, lines: [title] };
  const tryLines = (lines: string[]) => {
    const longest = Math.max(...lines.map((line) => line.length));
    const size = Math.min(
      MAX_WIDTH / (longest * charWidth),
      MAX_HEIGHT / (lines.length * lineHeight),
      300
    );
    if (size > best.size) best = { size: Math.floor(size), lines };
  };
  for (let limit = 1; limit <= title.length; limit++) {
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last !== undefined && last.length + 1 + word.length <= limit) {
        lines[lines.length - 1] = `${last} ${word}`;
      } else {
        lines.push(word);
      }
    }
    tryLines(lines);
  }
  return best;
}

const box = (style: Record<string, unknown>, children: unknown) => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

export async function renderCard({ title, subtitle, theme = 'violet' }: OgCard) {
  const [bajern, inter500, inter600] = await fonts;
  const c = themes[theme];
  const text = title.replaceAll("'", '’');
  const display = BAJERN_ONLY.test(text);
  const lineHeight = display ? 0.92 : 1.1;
  const { size, lines } = fitTitle(text, display ? 0.4 : 0.58, lineHeight);
  const seal = `data:image/svg+xml;base64,${Buffer.from(sealSvg(c.stamp, c.letters)).toString('base64')}`;

  const svg = await satori(
    box(
      {
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '36px 0 44px',
        background: c.bg,
        color: c.ink,
        fontFamily: 'Inter',
      },
      [
        { type: 'img', props: { src: seal, width: 116, height: 116 } },
        box(
          {
            flexDirection: 'column',
            alignItems: 'center',
            fontFamily: display ? 'Bajern' : 'Inter',
            fontWeight: display ? 400 : 600,
            fontSize: size,
            lineHeight,
            position: 'relative',
            top: -16,
          },
          lines.map((line) => box({ whiteSpace: 'nowrap' }, line))
        ),
        box({ fontSize: 30, fontWeight: 500, color: c.sub }, subtitle),
      ]
    ) as Parameters<typeof satori>[0],
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      fonts: [
        { name: 'Bajern', data: bajern, weight: 400, style: 'normal' },
        { name: 'Inter', data: inter500, weight: 500, style: 'normal' },
        { name: 'Inter', data: inter600, weight: 600, style: 'normal' },
      ],
    }
  );
  return sharp(Buffer.from(svg)).png({ palette: true }).toBuffer();
}

/** Copertina di un articolo (file in public/) con il sigillo in basso al centro */
export async function renderCover(publicPath: string) {
  const size = 104;
  const seal = await sharp(Buffer.from(sealSvg(POP, VIOLET))).resize(size, size).png().toBuffer();
  return sharp(resolve(root, 'public', publicPath.replace(/^\//, '')))
    .resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover' })
    .composite([{ input: seal, left: (OG_WIDTH - size) / 2, top: OG_HEIGHT - size - 24 }])
    .jpeg({ quality: 88 })
    .toBuffer();
}

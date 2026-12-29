import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { monogramSvg, MONOGRAM_WIDTH, MONOGRAM_HEIGHT } from './monogram';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// Gli stessi colori di tokens.css, in esadecimale: satori non legge oklch()
const VIOLET = '#272a71';
const INK = '#e7f4ff';
const PALE = '#bad9ef';

export interface OgCard {
  title: string;
  subtitle: string;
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

const MARGIN = 80;
const MAX_WIDTH = OG_WIDTH - MARGIN * 2;
const MAX_HEIGHT = 290;
const MAX_SIZE = 136;

/** Il corpo più grande che ci sta, con meno righe possibile a parità di corpo */
function fitTitle(title: string, charWidth: number, lineHeight: number) {
  const words = title.trim().split(/\s+/);
  let best = { size: 0, lines: [title] };
  const tryLines = (lines: string[]) => {
    const longest = Math.max(...lines.map((line) => line.length));
    const size = Math.min(
      MAX_WIDTH / (longest * charWidth),
      MAX_HEIGHT / (lines.length * lineHeight),
      MAX_SIZE
    );
    if (size > best.size) best = { size: Math.floor(size), lines };
  };
  for (let limit = title.length; limit > 0; limit--) {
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

export async function renderCard({ title, subtitle }: OgCard) {
  const [bajern, inter500, inter600] = await fonts;
  const text = title.replaceAll("'", '’');
  const display = BAJERN_ONLY.test(text);
  const lineHeight = display ? 0.95 : 1.1;
  const { size, lines } = fitTitle(text, display ? 0.4 : 0.58, lineHeight);
  const markHeight = 72;
  const mark = `data:image/svg+xml;base64,${Buffer.from(monogramSvg(INK)).toString('base64')}`;

  const svg = await satori(
    box(
      {
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        padding: `72px ${MARGIN}px`,
        background: VIOLET,
        color: INK,
        fontFamily: 'Inter',
      },
      [
        {
          type: 'img',
          props: {
            src: mark,
            width: Math.round((markHeight * MONOGRAM_WIDTH) / MONOGRAM_HEIGHT),
            height: markHeight,
          },
        },
        box({ flexDirection: 'column', alignItems: 'flex-start' }, [
          box(
            {
              flexDirection: 'column',
              alignItems: 'flex-start',
              fontFamily: display ? 'Bajern' : 'Inter',
              fontWeight: display ? 400 : 600,
              fontSize: size,
              lineHeight,
              // Compensa il bianco a sinistra della prima lettera
              marginLeft: display ? -Math.round(size * 0.03) : 0,
            },
            lines.map((line) => box({ whiteSpace: 'nowrap' }, line))
          ),
          box({ fontSize: 28, fontWeight: 500, color: PALE, marginTop: 28 }, subtitle),
        ]),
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

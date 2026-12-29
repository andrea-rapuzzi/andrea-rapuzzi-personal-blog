// Monogramma: la a e la r di Bajern accostate fino a toccarsi.
// Unica fonte per logo e immagini Open Graph. public/favicon.svg e
// public/apple-touch-icon.png usano lo stesso tracciato.
export const MONOGRAM_WIDTH = 580;
export const MONOGRAM_HEIGHT = 505;
export const MONOGRAM_PATH =
  'M0 418 100 501 179 432 260 500 332 431 277 384 277 78 177 0 97 69 0 151ZM100 363 100 72 177 137 177 428ZM275 112 322 151 322 505 422 423 422 92 436 79 498 132 580 63 503 0 423 68 375 27Z';

export const monogramSvg = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${MONOGRAM_WIDTH}" height="${MONOGRAM_HEIGHT}" viewBox="0 0 ${MONOGRAM_WIDTH} ${MONOGRAM_HEIGHT}"><path fill="${color}" d="${MONOGRAM_PATH}"/></svg>`;

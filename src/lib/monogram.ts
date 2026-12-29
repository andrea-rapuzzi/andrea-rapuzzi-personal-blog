// Sigillo: la a e la r di Bajern fuse in un'unica asta, dentro un timbro.
// Unica fonte per logo e immagini Open Graph. public/favicon.svg e
// public/apple-touch-icon.png usano gli stessi tracciati.
export const SEAL_VIEWBOX = '0 0 900 900';
export const SEAL_PATH =
  'M450.0 86.0A84.2 84.2 0 0 1 607.9 122.0A84.2 84.2 0 0 1 734.6 223.0A84.2 84.2 0 0 1 804.9 369.0A84.2 84.2 0 0 1 804.9 531.0A84.2 84.2 0 0 1 734.6 677.0A84.2 84.2 0 0 1 607.9 778.0A84.2 84.2 0 0 1 450.0 814.0A84.2 84.2 0 0 1 292.1 778.0A84.2 84.2 0 0 1 165.4 677.0A84.2 84.2 0 0 1 95.1 531.0A84.2 84.2 0 0 1 95.1 369.0A84.2 84.2 0 0 1 165.4 223.0A84.2 84.2 0 0 1 292.1 122.0A84.2 84.2 0 0 1 450.0 86.0Z';
export const LETTERS_PATH =
  'M199.9 642.6 314.9 738.1 405.7 658.7 498.9 736.9 581.7 657.6 518.4 603.5 518.4 267.7 534.5 252.8 605.8 313.7 700.1 234.4 611.6 161.9 512 246.5 403.4 161.9 311.4 241.3 199.9 335.6ZM314.9 579.4 314.9 244.7 403.4 319.5 403.4 654.1Z';

export const sealSvg = (stamp: string, letters: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="${SEAL_VIEWBOX}"><path fill="${stamp}" d="${SEAL_PATH}"/><path fill="${letters}" fill-rule="evenodd" d="${LETTERS_PATH}"/></svg>`;

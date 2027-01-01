export interface Book {
  title: string;
  author: string;
  /** Prima edizione in lingua originale */
  year: number;
}

export const books: Book[] = [
  { title: 'I miei stupidi intenti', author: 'Bernardo Zannoni', year: 2021 },
  { title: 'Quello che possiamo sapere', author: 'Ian McEwan', year: 2025 },
  { title: 'Fiori per Algernon', author: 'Daniel Keyes', year: 1966 },
  { title: 'Lo scarafaggio', author: 'Ian McEwan', year: 2019 },
  { title: 'La migliore offerta', author: 'Giuseppe Tornatore', year: 2013 },
  { title: 'I baffi', author: 'Emmanuel Carrère', year: 1986 },
  { title: 'Il nano', author: 'Pär Lagerkvist', year: 1944 },
];

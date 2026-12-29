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
  { title: 'Project Hail Mary', author: 'Andy Weir', year: 2021 },
  { title: 'Le schegge', author: 'Bret Easton Ellis', year: 2023 },
  { title: 'Considera l’aragosta', author: 'David Foster Wallace', year: 2005 },
  { title: 'Quando abbiamo smesso di capire il mondo', author: 'Benjamín Labatut', year: 2020 },
];

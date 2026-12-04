export type BoxNumber = 1 | 2 | 3 | 4 | 5;
export type IntervalUnit = 'day' | 'minute';
export type SessionMode = 'normal' | 'timed';

export interface Deck {
  id: string;
  name: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  box: BoxNumber;
  /** زمان مرور بعدی (میلی‌ثانیه از epoch) */
  nextReview: number;
}

export interface Settings {
  intervalUnit: IntervalUnit;
}

export interface SessionAnswer {
  cardId: string;
  correct: boolean;
  timedOut: boolean;
  fromBox: BoxNumber;
  fromNextReview: number;
  toBox: BoxNumber;
  toNextReview: number;
}

export interface Session {
  deckId: string;
  mode: SessionMode;
  /** شناسه کارت‌ها به ترتیب مرور (قدیمی‌ترین اول) */
  queue: string[];
  /** پاسخ‌های ثبت‌شده؛ answers[i] مربوط به queue[i] است */
  answers: SessionAnswer[];
  startedAt: number;
  finishedAt: number | null;
}

export interface AppData {
  version: 1;
  decks: Deck[];
  cards: Flashcard[];
  settings: Settings;
  session: Session | null;
}

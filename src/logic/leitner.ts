import type { BoxNumber, Flashcard, IntervalUnit } from '../types';

/*
 * جدول جعبه لایتنر
 *
 *  جعبه فعلی | پاسخ درست        | پاسخ غلط
 *  ----------|------------------|----------------
 *     1      | جعبه 2 (2 واحد)  | جعبه 1 (1 واحد)
 *     2      | جعبه 3 (4 واحد)  | جعبه 1 (1 واحد)
 *     3      | جعبه 4 (8 واحد)  | جعبه 1 (1 واحد)
 *     4      | جعبه 5 (16 واحد) | جعبه 1 (1 واحد)
 *     5      | جعبه 5 (16 واحد) | جعبه 1 (1 واحد)
 *
 * واحد در حالت عادی «روز» و در حالت آزمایشی «دقیقه» است.
 * فاصله مرور بر اساس جعبه «جدید» محاسبه می‌شود.
 */
const INTERVAL_STEPS: Record<BoxNumber, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };
const UNIT_MS: Record<IntervalUnit, number> = { day: 86_400_000, minute: 60_000 };

export function nextBox(box: BoxNumber, correct: boolean): BoxNumber {
  if (!correct) return 1;
  switch (box) {
    case 1:
      return 2;
    case 2:
      return 3;
    case 3:
      return 4;
    case 4:
    case 5:
      return 5;
  }
}

export function intervalMs(box: BoxNumber, unit: IntervalUnit): number {
  return INTERVAL_STEPS[box] * UNIT_MS[unit];
}

/** کارت تازه در جعبه اول است و از همان لحظه قابل مرور. */
export function createCard(id: string, deckId: string, question: string, answer: string, now: number): Flashcard {
  return { id, deckId, question, answer, box: 1, nextReview: now };
}

export function applyAnswer(card: Flashcard, correct: boolean, now: number, unit: IntervalUnit): Flashcard {
  const box = nextBox(card.box, correct);
  return { ...card, box, nextReview: now + intervalMs(box, unit) };
}

export function isDue(card: Flashcard, now: number): boolean {
  return card.nextReview <= now;
}

/** کارت‌های سررسیدشده، از قدیمی‌ترین زمان مرور. */
export function dueCards(cards: readonly Flashcard[], now: number): Flashcard[] {
  return cards.filter((c) => isDue(c, now)).sort((a, b) => a.nextReview - b.nextReview);
}

/** نزدیک‌ترین زمان مرور میان کارت‌ها؛ برای فهرست خالی null. */
export function earliestReview(cards: readonly Flashcard[]): number | null {
  let earliest: number | null = null;
  for (const card of cards) {
    if (earliest === null || card.nextReview < earliest) earliest = card.nextReview;
  }
  return earliest;
}

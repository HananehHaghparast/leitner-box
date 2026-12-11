import type { Flashcard } from '../types';
import { isDue } from './leitner';

export type ReviewFilter = 'all' | 'due' | 'notDue';

/** جست‌وجو (سوال یا پاسخ، بدون حساسیت به بزرگی حروف) و فیلتر وضعیت با هم اعمال می‌شوند. */
export function filterCards(cards: readonly Flashcard[], query: string, status: ReviewFilter, now: number): Flashcard[] {
  const needle = query.trim().toLocaleLowerCase();
  return cards.filter((card) => {
    if (status !== 'all' && isDue(card, now) !== (status === 'due')) return false;
    if (needle === '') return true;
    return card.question.toLocaleLowerCase().includes(needle) || card.answer.toLocaleLowerCase().includes(needle);
  });
}

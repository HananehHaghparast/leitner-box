import { formatNumber } from '../lib/format';
import { dueCards } from '../logic/leitner';
import type { Flashcard } from '../types';

export function CardCountLine({ cards, now }: { cards: readonly Flashcard[]; now: number }) {
  return (
    <p className="meta">
      {formatNumber(cards.length)} کارت · {formatNumber(dueCards(cards, now).length)} آماده مرور
    </p>
  );
}

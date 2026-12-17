import type { ReactNode } from 'react';
import { isDue } from '../logic/leitner';
import { formatDateTime, formatNumber } from '../lib/format';
import type { Flashcard } from '../types';

interface Props {
  card: Flashcard;
  now: number;
  deckName?: string;
  actions?: ReactNode;
}

export function CardItem({ card, now, deckName, actions }: Props) {
  const due = isDue(card, now);
  return (
    <li className="item">
      <div className="item-main">
        <p className="q" dir="auto">{card.question}</p>
        <p className="a" dir="auto">{card.answer}</p>
        <p className="meta">
          {deckName !== undefined && <span>{deckName} · </span>}
          <span>جعبه {formatNumber(card.box)}</span> ·{' '}
          <span className={due ? 'tag due' : 'tag'}>{due ? 'آماده مرور' : `مرور بعدی: ${formatDateTime(card.nextReview)}`}</span>
        </p>
      </div>
      {actions !== undefined && <div className="item-actions">{actions}</div>}
    </li>
  );
}

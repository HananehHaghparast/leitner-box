import type { Dispatch } from 'react';
import { currentCardId, summarize } from '../logic/session';
import { formatNumber } from '../lib/format';
import type { Action } from '../state/reducer';
import type { Flashcard, Session } from '../types';
import { StudyCard } from './StudyCard';

interface Props {
  session: Session;
  cards: readonly Flashcard[];
  dispatch: Dispatch<Action>;
}

export function StudyRunner({ session, cards, dispatch }: Props) {
  const cardId = currentCardId(session);
  const card = cards.find((c) => c.id === cardId);
  const stats = summarize(session, Date.now());
  const finish = () => dispatch({ type: 'finishSession', now: Date.now() });

  return (
    <section className="study">
      <header className="study-bar">
        <span>
          کارت {formatNumber(Math.min(stats.answered + 1, stats.total))} از {formatNumber(stats.total)}
        </span>
        <span className="ok-text">درست: {formatNumber(stats.correct)}</span>
        <span className="bad-text">غلط: {formatNumber(stats.wrong)}</span>
        <button className="btn small" onClick={finish}>
          پایان جلسه
        </button>
      </header>
      {card ? (
        <StudyCard
          key={card.id}
          card={card}
          onAnswer={(correct) => dispatch({ type: 'answer', cardId: card.id, correct, timedOut: false, now: Date.now() })}
        />
      ) : (
        <p className="empty">کارت جاری پیدا نشد.</p>
      )}
    </section>
  );
}

import type { Dispatch } from 'react';
import { currentCardId, summarize, TIME_LIMIT_MS, WARNING_MS } from '../logic/session';
import { formatNumber } from '../lib/format';
import { useDeadline } from '../lib/useDeadline';
import type { Action } from '../state/reducer';
import type { Flashcard, Session } from '../types';
import { StudyCard } from './StudyCard';

interface Props {
  session: Session;
  cards: readonly Flashcard[];
  dispatch: Dispatch<Action>;
}

export function StudyRunner({ session, cards, dispatch }: Props) {
  const timed = session.mode === 'timed';
  const cardId = currentCardId(session);
  const card = cards.find((c) => c.id === cardId);
  const stats = summarize(session, Date.now());

  const remaining = useDeadline(cardId ?? '', TIME_LIMIT_MS, timed && card !== undefined, () => {
    if (card) dispatch({ type: 'answer', cardId: card.id, correct: false, timedOut: true, now: Date.now() });
  });

  const seconds = Math.ceil(remaining / 1000);
  const warning = remaining <= WARNING_MS;

  return (
    <section className="study">
      <header className="study-bar">
        <span>
          کارت {formatNumber(Math.min(stats.answered + 1, stats.total))} از {formatNumber(stats.total)}
        </span>
        <span className="ok-text">درست: {formatNumber(stats.correct)}</span>
        <span className="bad-text">غلط: {formatNumber(stats.wrong)}</span>
        <button className="btn small" onClick={() => dispatch({ type: 'finishSession', now: Date.now() })}>
          پایان جلسه
        </button>
      </header>
      {timed && (
        <div className={warning ? 'timer warn' : 'timer'} role="timer" aria-label="زمان باقی‌مانده">
          <div className="timer-bar" style={{ width: `${(remaining / TIME_LIMIT_MS) * 100}%` }} />
          <span>{formatNumber(seconds)} ثانیه</span>
        </div>
      )}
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

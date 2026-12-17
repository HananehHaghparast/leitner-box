import { useEffect } from 'react';
import { currentCardId, summarize, TIME_LIMIT_MS, WARNING_MS } from '../logic/session';
import { formatNumber } from '../lib/format';
import { useDeadline } from '../lib/useDeadline';
import { useStore } from '../state/store';
import type { Flashcard, Session } from '../types';
import { StudyCard } from './StudyCard';

interface Props {
  session: Session;
  cards: readonly Flashcard[];
}

export function StudyRunner({ session, cards }: Props) {
  const { runtime, dispatch } = useStore();
  const timed = session.mode === 'timed';
  const cardId = currentCardId(session);
  const card = cards.find((c) => c.id === cardId);
  const stats = summarize(session, Date.now());

  const { deadline, undoIds, redoStack } = runtime;
  useEffect(() => {
    if (timed && cardId !== null) dispatch({ type: 'showTimedCard', cardId, now: Date.now() });
  }, [timed, cardId, dispatch]);
  const remaining = useDeadline(timed && deadline?.cardId === cardId ? deadline.at : null, TIME_LIMIT_MS);

  function answer(target: Flashcard, correct: boolean) {
    dispatch({ type: 'answer', cardId: target.id, correct, timedOut: false, now: Date.now() });
  }

  function redo() {
    const next = redoStack[redoStack.length - 1];
    if (next) dispatch({ type: 'redoAnswer', answer: next, now: Date.now() });
  }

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
        <StudyCard key={card.id} card={card} onAnswer={(correct) => answer(card, correct)} />
      ) : (
        <p className="empty">کارت جاری پیدا نشد.</p>
      )}
      {!timed && (
        <div className="row center">
          <button className="btn small" onClick={() => dispatch({ type: 'undoAnswer' })} disabled={undoIds.length === 0}>
            بازگردانی (Undo)
          </button>
          <button className="btn small" onClick={redo} disabled={redoStack.length === 0}>
            اعمال دوباره (Redo)
          </button>
        </div>
      )}
    </section>
  );
}

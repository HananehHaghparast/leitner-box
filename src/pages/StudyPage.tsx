import { EmptyState } from '../components/EmptyState';
import { MissingDeck } from '../components/MissingDeck';
import { SessionResult } from '../components/SessionResult';
import { StudyRunner } from '../components/StudyRunner';
import { formatDateTime, formatNumber } from '../lib/format';
import { useNow } from '../lib/hooks';
import { dueCards, earliestReview } from '../logic/leitner';
import { activeSession, summarize } from '../logic/session';
import { quizPath, studyPath } from '../router';
import { useStore } from '../state/store';

export function StudyPage({ deckId }: { deckId: string }) {
  const { data, dispatch } = useStore();
  const now = useNow();
  const deck = data.decks.find((d) => d.id === deckId);

  if (!deck) {
    return <MissingDeck />;
  }

  const { session } = data;
  const running = activeSession(session);

  if (running !== null) {
    if (running.deckId !== deckId) {
      const other = data.decks.find((d) => d.id === running.deckId);
      return (
        <EmptyState>
          <p>یک جلسه نیمه‌تمام برای مجموعه «{other?.name ?? 'نامشخص'}» دارید و همزمان فقط یک جلسه مجاز است.</p>
          <div className="row center">
            <a className="btn primary" href={studyPath(running.deckId)}>
              ادامه آن جلسه
            </a>
            <button className="btn" onClick={() => dispatch({ type: 'discardSession' })}>
              رها کردن آن جلسه
            </button>
          </div>
        </EmptyState>
      );
    }
    return <StudyRunner session={running} cards={data.cards} dispatch={dispatch} />;
  }

  if (session !== null && session.deckId === deckId) {
    return (
      <SessionResult
        summary={summarize(session, now)}
        timed={session.mode === 'timed'}
        onClose={() => dispatch({ type: 'discardSession' })}
      />
    );
  }

  const deckCards = data.cards.filter((c) => c.deckId === deckId);
  const due = dueCards(deckCards, now);
  const next = earliestReview(deckCards);

  return (
    <section>
      <a className="back" href="#/">
        ← مجموعه‌ها
      </a>
      <h1>مطالعه: {deck.name}</h1>
      {due.length === 0 ? (
        <EmptyState>
          {next === null
            ? 'این مجموعه کارتی ندارد.'
            : `کارت سررسیدشده‌ای نیست. نزدیک‌ترین مرور: ${formatDateTime(next)}`}
        </EmptyState>
      ) : (
        <>
          <p>{formatNumber(due.length)} کارت آماده مرور است.</p>
          <div className="row">
            <button className="btn primary" onClick={() => dispatch({ type: 'startSession', deckId, mode: 'normal', now: Date.now() })}>
              شروع جلسه
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'startSession', deckId, mode: 'timed', now: Date.now() })}>
              جلسه زمان‌دار (۱۵ ثانیه برای هر کارت)
            </button>
          </div>
        </>
      )}
      <h2>آزمون نوشتاری</h2>
      <p className="muted">تمرین مستقل است و جعبه و زمان مرور کارت‌ها را تغییر نمی‌دهد.</p>
      {deckCards.length > 0 && (
        <a className="btn" href={quizPath(deckId)}>
          شروع آزمون نوشتاری
        </a>
      )}
    </section>
  );
}

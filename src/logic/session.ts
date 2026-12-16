import type { Flashcard, IntervalUnit, Session, SessionAnswer, SessionMode } from '../types';
import { applyAnswer, dueCards } from './leitner';

export const TIME_LIMIT_MS = 15_000;
export const WARNING_MS = 5_000;

export function createSession(deckId: string, mode: SessionMode, cards: readonly Flashcard[], now: number): Session | null {
  const due = dueCards(
    cards.filter((c) => c.deckId === deckId),
    now,
  );
  if (due.length === 0) return null;
  return { deckId, mode, queue: due.map((c) => c.id), answers: [], startedAt: now, finishedAt: null };
}

/** جلسه نیمه‌تمام، یا null. */
export function activeSession(session: Session | null): Session | null {
  return session !== null && session.finishedAt === null ? session : null;
}

export function currentCardId(session: Session): string | null {
  if (session.finishedAt !== null) return null;
  return session.queue[session.answers.length] ?? null;
}

export interface AnswerResult {
  session: Session;
  card: Flashcard;
}

/** پاسخ را فقط برای کارت جاری ثبت می‌کند؛ پاسخ تکراری یا قدیمی null برمی‌گرداند. */
export function recordAnswer(
  session: Session,
  card: Flashcard,
  correct: boolean,
  timedOut: boolean,
  now: number,
  unit: IntervalUnit,
): AnswerResult | null {
  if (currentCardId(session) !== card.id) return null;
  const updated = applyAnswer(card, correct, now, unit);
  const answer: SessionAnswer = {
    cardId: card.id,
    correct,
    timedOut,
    fromBox: card.box,
    fromNextReview: card.nextReview,
    toBox: updated.box,
    toNextReview: updated.nextReview,
  };
  const answers = [...session.answers, answer];
  const finishedAt = answers.length >= session.queue.length ? now : null;
  return { session: { ...session, answers, finishedAt }, card: updated };
}

/** آخرین پاسخ را برمی‌گرداند و وضعیت کارت را به حالت قبل برمی‌گرداند. فقط در جلسه عادی نیمه‌تمام. */
export function undoLastAnswer(session: Session, cards: readonly Flashcard[]): AnswerResult | null {
  const last = session.answers[session.answers.length - 1];
  const card = cards.find((c) => c.id === last?.cardId);
  if (session.finishedAt !== null || session.mode !== 'normal' || !last || !card) return null;
  return {
    session: { ...session, answers: session.answers.slice(0, -1) },
    card: { ...card, box: last.fromBox, nextReview: last.fromNextReview },
  };
}

/** پاسخ برگردانده‌شده را دوباره اعمال می‌کند؛ فقط اگر کارت جاری همان باشد. */
export function redoAnswer(session: Session, cards: readonly Flashcard[], answer: SessionAnswer, now: number): AnswerResult | null {
  const card = cards.find((c) => c.id === answer.cardId);
  if (session.mode !== 'normal' || currentCardId(session) !== answer.cardId || !card) return null;
  const answers = [...session.answers, answer];
  const finishedAt = answers.length >= session.queue.length ? now : null;
  return {
    session: { ...session, answers, finishedAt },
    card: { ...card, box: answer.toBox, nextReview: answer.toNextReview },
  };
}

export function finishSession(session: Session, now: number): Session {
  return session.finishedAt === null ? { ...session, finishedAt: now } : session;
}

/** حذف یک کارت از جلسه (وقتی کارت پاک شده است). */
export function removeCardFromSession(session: Session, cardId: string, now: number): Session {
  if (!session.queue.includes(cardId)) return session;
  const queue = session.queue.filter((id) => id !== cardId);
  const answers = session.answers.filter((a) => a.cardId !== cardId);
  const finishedAt = session.finishedAt ?? (answers.length >= queue.length ? now : null);
  return { ...session, queue, answers, finishedAt };
}

export interface SessionSummary {
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  successPercent: number;
  durationMs: number;
  boxChanged: number;
  timedOut: number;
}

export function summarize(session: Session, now: number): SessionSummary {
  const answered = session.answers.length;
  const correct = session.answers.filter((a) => a.correct).length;
  const end = session.finishedAt ?? now;
  return {
    total: session.queue.length,
    answered,
    correct,
    wrong: answered - correct,
    successPercent: answered === 0 ? 0 : Math.round((correct / answered) * 100),
    durationMs: Math.max(0, end - session.startedAt),
    boxChanged: session.answers.filter((a) => a.fromBox !== a.toBox).length,
    timedOut: session.answers.filter((a) => a.timedOut).length,
  };
}

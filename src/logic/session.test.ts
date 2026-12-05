import { describe, expect, it } from 'vitest';
import { createCard } from './leitner';
import { activeSession, createSession, currentCardId, recordAnswer, summarize } from './session';

const cards = [createCard('b', 'd', 'q2', 'a2', 20), createCard('a', 'd', 'q1', 'a1', 10), createCard('x', 'other', 'q', 'a', 0)];

describe('جلسه مطالعه', () => {
  it('بدون کارت سررسیدشده جلسه‌ای ساخته نمی‌شود', () => {
    expect(createSession('d', 'normal', cards, 5)).toBeNull();
  });

  it('فقط کارت‌های همان مجموعه و از قدیمی‌ترین', () => {
    const session = createSession('d', 'normal', cards, 100);
    expect(session?.queue).toEqual(['a', 'b']);
  });

  it('پاسخ فقط برای کارت جاری ثبت می‌شود و پایان جلسه را می‌بندد', () => {
    const session = createSession('d', 'normal', cards, 100);
    if (session === null) throw new Error('جلسه باید ساخته می‌شد');
    const [first, second] = [cards[1], cards[0]];
    if (!first || !second) throw new Error('داده آزمون ناقص است');

    expect(recordAnswer(session, second, true, false, 101, 'day')).toBeNull();
    const step1 = recordAnswer(session, first, true, false, 101, 'day');
    expect(step1?.session.answers).toHaveLength(1);
    if (!step1) throw new Error('پاسخ اول باید ثبت می‌شد');
    expect(recordAnswer(step1.session, first, true, false, 102, 'day')).toBeNull();
    expect(currentCardId(step1.session)).toBe('b');

    const step2 = recordAnswer(step1.session, second, false, true, 103, 'day');
    expect(step2?.session.finishedAt).toBe(103);
    expect(activeSession(step2?.session ?? null)).toBeNull();
    const summary = step2 ? summarize(step2.session, 200) : null;
    expect(summary?.correct).toBe(1);
    expect(summary?.wrong).toBe(1);
    expect(summary?.timedOut).toBe(1);
    expect(summary?.boxChanged).toBe(1);
    expect(summary?.successPercent).toBe(50);
  });
});

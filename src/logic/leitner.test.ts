import { describe, expect, it } from 'vitest';
import type { BoxNumber } from '../types';
import { applyAnswer, createCard, dueCards, earliestReview, nextBox } from './leitner';

const DAY = 86_400_000;
const MINUTE = 60_000;

const TABLE: { box: BoxNumber; correctBox: BoxNumber; correctDays: number }[] = [
  { box: 1, correctBox: 2, correctDays: 2 },
  { box: 2, correctBox: 3, correctDays: 4 },
  { box: 3, correctBox: 4, correctDays: 8 },
  { box: 4, correctBox: 5, correctDays: 16 },
  { box: 5, correctBox: 5, correctDays: 16 },
];

describe('جدول جعبه لایتنر', () => {
  for (const row of TABLE) {
    const card = { ...createCard('c', 'd', 'q', 'a', 0), box: row.box };

    it(`جعبه ${row.box}: پاسخ درست`, () => {
      const next = applyAnswer(card, true, 1000, 'day');
      expect(next.box).toBe(row.correctBox);
      expect(next.nextReview).toBe(1000 + row.correctDays * DAY);
    });

    it(`جعبه ${row.box}: پاسخ غلط`, () => {
      const next = applyAnswer(card, false, 1000, 'day');
      expect(next.box).toBe(1);
      expect(next.nextReview).toBe(1000 + DAY);
    });
  }

  it('در حالت آزمایشی فاصله‌ها دقیقه‌ای است', () => {
    const next = applyAnswer({ ...createCard('c', 'd', 'q', 'a', 0), box: 3 }, true, 0, 'minute');
    expect(next.nextReview).toBe(8 * MINUTE);
  });

  it('nextBox از جعبه پنجم بالاتر نمی‌رود', () => {
    expect(nextBox(5, true)).toBe(5);
  });
});

describe('کارت‌های سررسیدشده', () => {
  it('کارت تازه در جعبه اول و آماده مرور است', () => {
    const card = createCard('c', 'd', 'q', 'a', 50);
    expect(card.box).toBe(1);
    expect(dueCards([card], 50)).toHaveLength(1);
  });

  it('از قدیمی‌ترین مرتب می‌شوند و سررسیدنشده‌ها حذف می‌شوند', () => {
    const a = { ...createCard('a', 'd', 'q', 'a', 30) };
    const b = { ...createCard('b', 'd', 'q', 'a', 10) };
    const c = { ...createCard('c', 'd', 'q', 'a', 999) };
    expect(dueCards([a, b, c], 100).map((x) => x.id)).toEqual(['b', 'a']);
    expect(earliestReview([a, b, c])).toBe(10);
    expect(earliestReview([])).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { buildClozeCards } from '../logic/cloze';
import { exportJson, parseImport } from '../logic/exchange';
import { parseAppData } from './schema';
import { emptyData } from './storage';

const decks = [{ id: 'd', name: 'D' }, { id: 'e', name: 'E' }];
const cards = buildClozeCards('[[A]] first, [[A]] second', [], 'd', 'g', ['1', '2'], 0) ?? [];
const data = { ...emptyData(), decks, cards };

function importCards(value: unknown) {
  return parseImport(JSON.stringify({ format: 'leitner-box', version: 1, decks, cards: value }));
}

describe('اعتبارسنجی ورودی و داده خراب', () => {
  it('خروجی سالم دوباره بدون تغییر وارد می‌شود', () => {
    expect(parseImport(exportJson(data))).toEqual({ ok: true, decks, cards });
    expect(importCards([...cards].reverse()).ok).toBe(true);
  });
  it('زمان خارج از محدوده و جعبه نامعتبر رد می‌شوند', () => {
    expect(importCards(cards.map((c) => ({ ...c, nextReview: 1e100 }))).ok).toBe(false);
    expect(importCards(cards.map((c) => ({ ...c, box: 9 }))).ok).toBe(false);
  });
  it('گروه ناقص، تکراری یا ناسازگار رد می‌شود', () => {
    expect(importCards(cards.slice(0, 1)).ok).toBe(false);
    expect(importCards(cards.map((c) => c.id === '2' ? { ...c, deckId: 'e' } : c)).ok).toBe(false);
    expect(importCards(cards.map((c) => ({ ...c, question: '[...] first, A second' }))).ok).toBe(false);
    expect(importCards(cards.map((c) => ({ ...c, cloze: { ...c.cloze, source: 'broken' } }))).ok).toBe(false);
  });
  it('داده خراب باعث خراب شدن مجموعه مستقل سالم نمی‌شود', () => {
    const normal = { id: 'n', deckId: 'e', question: 'q', answer: 'a', box: 1, nextReview: 0 };
    const parsed = parseAppData({ ...data, cards: [...cards.slice(0, 1), normal] });
    expect(parsed?.data.cards).toEqual([normal]);
    expect(parsed?.dropped).toBe(1);
  });
  it('جلسه فعال بدون کارت باقی‌مانده بازیابی نمی‌شود', () => {
    const parsed = parseAppData({ ...data, session: { deckId: 'd', mode: 'normal', queue: [], answers: [], startedAt: 1, finishedAt: null } });
    expect(parsed?.data.session).toBeNull();
    expect(parsed?.dropped).toBe(1);
  });
});

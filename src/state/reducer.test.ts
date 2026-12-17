import { describe, expect, it } from 'vitest';
import { emptyData } from '../storage/storage';
import type { AppData } from '../types';
import { reducer, type Action } from './reducer';

function run(actions: Action[], start: AppData = emptyData()): AppData {
  return actions.reduce(reducer, start);
}

const SETUP: Action[] = [
  { type: 'setIntervalUnit', unit: 'minute' },
  { type: 'addDeck', id: 'd', name: 'زبان' },
  { type: 'addCard', id: 'c1', deckId: 'd', question: 'q1', answer: 'a1', now: 1 },
  { type: 'addCard', id: 'c2', deckId: 'd', question: 'q2', answer: 'a2', now: 2 },
];

describe('reducer: مجموعه‌ها و کارت‌ها', () => {
  it('نام خالی یا تکراری پذیرفته نمی‌شود', () => {
    const state = run([...SETUP, { type: 'addDeck', id: 'x', name: '  زبان ' }, { type: 'addDeck', id: 'y', name: ' ' }]);
    expect(state.decks).toHaveLength(1);
  });

  it('کارت با سوال یا پاسخ خالی افزوده نمی‌شود', () => {
    const state = run([...SETUP, { type: 'addCard', id: 'c3', deckId: 'd', question: '', answer: 'a', now: 3 }]);
    expect(state.cards).toHaveLength(2);
  });

  it('حذف مجموعه، کارت‌ها و جلسه‌اش را هم پاک می‌کند', () => {
    const state = run([...SETUP, { type: 'startSession', deckId: 'd', mode: 'normal', now: 10 }, { type: 'deleteDeck', id: 'd' }]);
    expect(state.cards).toHaveLength(0);
    expect(state.session).toBeNull();
  });
});

describe('reducer: جلسه', () => {
  const started: Action[] = [...SETUP, { type: 'startSession', deckId: 'd', mode: 'normal', now: 10 }];

  it('دو کلیک سریع روی یک کارت یک پاسخ ثبت می‌کند', () => {
    const answer: Action = { type: 'answer', cardId: 'c1', correct: true, timedOut: false, now: 11 };
    const state = run([...started, answer, answer]);
    expect(state.session?.answers).toHaveLength(1);
  });

  it('همزمان فقط یک جلسه نیمه‌تمام مجاز است', () => {
    const state = run([...started, { type: 'startSession', deckId: 'd', mode: 'timed', now: 12 }]);
    expect(state.session?.mode).toBe('normal');
  });

  it('Undo وضعیت کارت را برمی‌گرداند و Redo دوباره اعمال می‌کند', () => {
    const answered = run([...started, { type: 'answer', cardId: 'c1', correct: true, timedOut: false, now: 11 }]);
    const answer = answered.session?.answers[0];
    if (!answer) throw new Error('پاسخ باید ثبت می‌شد');

    const undone = run([{ type: 'undoAnswer' }], answered);
    expect(undone.cards).toEqual(run(started).cards);
    expect(undone.session?.answers).toHaveLength(0);

    expect(run([{ type: 'redoAnswer', answer, now: 12 }], undone)).toEqual(answered);
  });

  it('Undo در حالت زمان‌دار کار نمی‌کند', () => {
    const timed = run([...SETUP, { type: 'startSession', deckId: 'd', mode: 'timed', now: 10 }, { type: 'answer', cardId: 'c1', correct: true, timedOut: false, now: 11 }]);
    expect(run([{ type: 'undoAnswer' }], timed)).toEqual(timed);
  });
});

describe('reducer: جای خالی', () => {
  it('ویرایش متن فقط کارت تازه می‌سازد و کارت حذف‌شده را پاک می‌کند', () => {
    const created = run([...SETUP, { type: 'saveCloze', deckId: 'd', groupId: 'g', text: '[[A]] [[B]]', ids: ['k1', 'k2'], now: 5 }]);
    const edited = run([{ type: 'saveCloze', deckId: 'd', groupId: 'g', text: '[[A]] [[C]]', ids: ['k3', 'k4'], now: 6 }], created);
    expect(edited.cards.filter((c) => c.cloze).map((c) => c.answer)).toEqual(['A', 'C']);
    const before = created.cards.find((c) => c.id === 'k1');
    const after = edited.cards.find((c) => c.id === 'k1');
    expect([after?.box, after?.nextReview]).toEqual([before?.box, before?.nextReview]);
  });

  it('متن نامعتبر هیچ تغییری نمی‌دهد', () => {
    const before = run(SETUP);
    expect(run([{ type: 'saveCloze', deckId: 'd', groupId: 'g', text: 'بدون جای خالی', ids: ['k'], now: 5 }], before)).toEqual(before);
  });
});

it('حذف یک کارت جای خالی، متن و وضعیت کارت دیگر و صف جلسه را حفظ می‌کند', () => {
  const created = run([
    ...SETUP,
    { type: 'saveCloze', deckId: 'd', groupId: 'g', text: '[[A]] first, [[A]] second', ids: ['k1', 'k2'], now: 5 },
    { type: 'startSession', deckId: 'd', mode: 'normal', now: 10 },
  ]);
  const edited = run([{ type: 'deleteCard', id: 'k1', now: 11 }], created);
  expect(edited.cards.filter((c) => c.cloze).map((c) => [c.id, c.cloze?.source, c.box, c.nextReview])).toEqual([['k2', 'A first, [[A]] second', 1, 5]]);
  expect(edited.session?.queue).toEqual(['c1', 'c2', 'k2']);
  expect(run([{ type: 'deleteCard', id: 'k2', now: 12 }], edited).cards.filter((c) => c.cloze)).toEqual([]);
});

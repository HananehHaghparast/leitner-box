import { describe, expect, it } from 'vitest';
import { emptyData } from '../storage/storage';
import { reducer } from './reducer';
import { initRuntime, runtimeReducer } from './sessionRuntime';
import type { SessionMode } from '../types';

function setup(mode: SessionMode) {
  let data = reducer(emptyData(), { type: 'addDeck', id: 'd', name: 'D' });
  for (const id of ['a', 'b', 'c']) data = reducer(data, { type: 'addCard', id, deckId: 'd', question: id, answer: id, now: 0 });
  return runtimeReducer(initRuntime(data), { type: 'startSession', deckId: 'd', mode, now: 100 });
}

describe('وضعیت موقت جلسه', () => {
  it('بازگشت به صفحه زمان کارت را تمدید نمی‌کند و پاسخ دیرهنگام غلط است', () => {
    const started = runtimeReducer(setup('timed'), { type: 'showTimedCard', cardId: 'a', now: 200 });
    expect(started.deadline?.at).toBe(15200);
    const returned = runtimeReducer(started, { type: 'showTimedCard', cardId: 'a', now: 5000 });
    expect(returned).toBe(started);
    const answered = runtimeReducer(returned, { type: 'answer', cardId: 'a', correct: true, timedOut: false, now: 15200 });
    expect(answered.data.session?.answers.map((a) => [a.correct, a.timedOut])).toEqual([[false, true]]);
    expect(answered.deadline).toBeNull();
    expect(runtimeReducer(answered, { type: 'expireTimedCard', cardId: 'a', deadline: 15200, now: 15201 })).toBe(answered);
  });
  it('پاسخ به‌موقع ثبت می‌شود و پایان زودهنگام تایمر را پاک می‌کند', () => {
    const started = runtimeReducer(setup('timed'), { type: 'showTimedCard', cardId: 'a', now: 200 });
    const answered = runtimeReducer(started, { type: 'answer', cardId: 'a', correct: true, timedOut: false, now: 15199 });
    expect(answered.data.session?.answers[0]?.correct).toBe(true);
    const next = runtimeReducer(answered, { type: 'showTimedCard', cardId: 'b', now: 15200 });
    expect(runtimeReducer(next, { type: 'finishSession', now: 15201 }).deadline).toBeNull();
  });
  it('بارگذاری دوباره مهلت تازه می‌دهد اما پاسخ‌های ثبت‌شده حفظ می‌شوند', () => {
    const started = runtimeReducer(setup('timed'), { type: 'showTimedCard', cardId: 'a', now: 200 });
    const answered = runtimeReducer(started, { type: 'answer', cardId: 'a', correct: true, timedOut: false, now: 300 });
    const reloaded = initRuntime(answered.data);
    expect(reloaded.data.session?.answers).toHaveLength(1);
    expect(runtimeReducer(reloaded, { type: 'showTimedCard', cardId: 'b', now: 10000 }).deadline?.at).toBe(25000);
  });
  it('Undo و Redo فقط پاسخ واقعی را ثبت می‌کنند و با پاسخ جدید Redo پاک می‌شود', () => {
    const started = setup('normal');
    const action = { type: 'answer', cardId: 'a', correct: true, timedOut: false, now: 200 };
    const answered = runtimeReducer(started, { ...action, type: 'answer' });
    expect(runtimeReducer(answered, { ...action, type: 'answer' })).toBe(answered);
    const undone = runtimeReducer(answered, { type: 'undoAnswer' });
    expect(undone.undoIds).toEqual([]);
    const answer = undone.redoStack[0];
    if (!answer) throw new Error('redo missing');
    const redone = runtimeReducer(undone, { type: 'redoAnswer', answer, now: 201 });
    expect(redone.data).toEqual(answered.data);
    expect(runtimeReducer(undone, { type: 'answer', cardId: 'a', correct: false, timedOut: false, now: 202 }).redoStack).toEqual([]);
    expect(runtimeReducer(initRuntime(answered.data), { type: 'undoAnswer' }).data).toEqual(answered.data);
  });
});

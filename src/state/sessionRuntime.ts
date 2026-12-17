import { activeSession, currentCardId, TIME_LIMIT_MS } from '../logic/session';
import type { AppData, SessionAnswer } from '../types';
import { reducer, type Action } from './reducer';

interface Deadline { cardId: string; at: number }

/** وضعیت موقتی رابط مطالعه؛ عمداً در LocalStorage ذخیره نمی‌شود. */
export interface SessionRuntime {
  data: AppData;
  deadline: Deadline | null;
  undoIds: string[];
  redoStack: SessionAnswer[];
}

export type RuntimeAction = Action
  | { type: 'showTimedCard'; cardId: string; now: number }
  | { type: 'expireTimedCard'; cardId: string; deadline: number; now: number };

export function initRuntime(data: AppData): SessionRuntime {
  return { data, deadline: null, undoIds: [], redoStack: [] };
}

export function runtimeReducer(state: SessionRuntime, action: RuntimeAction): SessionRuntime {
  const session = activeSession(state.data.session);
  const current = session ? currentCardId(session) : null;
  if (action.type === 'showTimedCard') {
    if (session?.mode !== 'timed' || current !== action.cardId || state.deadline?.cardId === current) return state;
    return { ...state, deadline: { cardId: action.cardId, at: action.now + TIME_LIMIT_MS } };
  }
  if (action.type === 'expireTimedCard') {
    if (state.deadline?.cardId !== action.cardId || state.deadline.at !== action.deadline || action.now < action.deadline) return state;
    return runtimeReducer(state, { type: 'answer', cardId: action.cardId, correct: false, timedOut: true, now: action.now });
  }
  let actual = action;
  if (action.type === 'answer' && session?.mode === 'timed') {
    if (current !== action.cardId || state.deadline?.cardId !== current) return state;
    const expired = action.now >= state.deadline.at;
    if (action.timedOut && !expired) return state;
    if (expired) actual = { ...action, correct: false, timedOut: true };
  }
  const last = session?.answers[session.answers.length - 1];
  const redo = state.redoStack[state.redoStack.length - 1];
  if (action.type === 'undoAnswer' && (!last || !state.undoIds.includes(last.cardId))) return state;
  if (action.type === 'redoAnswer' && (!redo || redo !== action.answer)) return state;
  const data = reducer(state.data, actual);
  if (data === state.data) return state;
  const running = activeSession(data.session);
  if (!running || !session || action.type === 'startSession' || action.type === 'replaceAll') return initRuntime(data);
  const nextId = currentCardId(running);
  let undoIds = state.undoIds.filter((id) => running.answers.some((a) => a.cardId === id));
  let redoStack = state.redoStack;
  if (action.type === 'answer') {
    if (running.mode === 'normal') undoIds = [...undoIds, action.cardId];
    redoStack = [];
  } else if (action.type === 'undoAnswer' && last) {
    redoStack = [...redoStack, last];
  } else if (action.type === 'redoAnswer') {
    undoIds = [...undoIds, action.answer.cardId];
    redoStack = redoStack.slice(0, -1);
  } else if (session.queue !== running.queue) {
    // حذف کارت می‌تواند زنجیره Redo را تغییر دهد.
    redoStack = [];
  }
  const deadline = state.deadline?.cardId === nextId ? state.deadline : null;
  return { data, deadline, undoIds, redoStack };
}

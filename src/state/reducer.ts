import type { AppData, Deck, Flashcard, IntervalUnit, Session, SessionAnswer, SessionMode } from '../types';
import { buildClozeCards, removeClozeCard } from '../logic/cloze';
import { createCard } from '../logic/leitner';
import {
  type AnswerResult,
  activeSession,
  createSession,
  finishSession,
  recordAnswer,
  redoAnswer,
  removeCardFromSession,
  undoLastAnswer,
} from '../logic/session';
import { hasCardErrors, validateCard, validateDeckName } from '../logic/validation';

export type Action =
  | { type: 'addDeck'; id: string; name: string }
  | { type: 'renameDeck'; id: string; name: string }
  | { type: 'deleteDeck'; id: string }
  | { type: 'addCard'; id: string; deckId: string; question: string; answer: string; now: number }
  | { type: 'updateCard'; id: string; question: string; answer: string }
  | { type: 'deleteCard'; id: string; now: number }
  | { type: 'setIntervalUnit'; unit: IntervalUnit }
  | { type: 'startSession'; deckId: string; mode: SessionMode; now: number }
  | { type: 'answer'; cardId: string; correct: boolean; timedOut: boolean; now: number }
  | { type: 'undoAnswer' }
  | { type: 'redoAnswer'; answer: SessionAnswer; now: number }
  | { type: 'saveCloze'; deckId: string; groupId: string; text: string; ids: string[]; now: number }
  | { type: 'deleteCloze'; groupId: string; now: number }
  | { type: 'finishSession'; now: number }
  | { type: 'discardSession' }
  | { type: 'replaceAll'; decks: Deck[]; cards: Flashcard[] };

function removeCardsFromSession(session: Session | null, ids: readonly string[], now: number): Session | null {
  return session === null ? null : ids.reduce((s, id) => removeCardFromSession(s, id, now), session);
}

function applyResult(state: AppData, result: AnswerResult): AppData {
  return { ...state, session: result.session, cards: state.cards.map((c) => (c.id === result.card.id ? result.card : c)) };
}

/** همه تغییرات داده فقط از همین تابع خالص می‌گذرند. */
export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'addDeck': {
      const name = action.name.trim();
      if (validateDeckName(name, state.decks) !== null) return state;
      return { ...state, decks: [...state.decks, { id: action.id, name }] };
    }
    case 'renameDeck': {
      const name = action.name.trim();
      if (validateDeckName(name, state.decks, action.id) !== null) return state;
      return { ...state, decks: state.decks.map((d) => (d.id === action.id ? { ...d, name } : d)) };
    }
    case 'deleteDeck':
      return {
        ...state,
        decks: state.decks.filter((d) => d.id !== action.id),
        cards: state.cards.filter((c) => c.deckId !== action.id),
        session: state.session?.deckId === action.id ? null : state.session,
      };
    case 'addCard': {
      if (!state.decks.some((d) => d.id === action.deckId)) return state;
      if (hasCardErrors(validateCard(action.question, action.answer))) return state;
      const card = createCard(action.id, action.deckId, action.question.trim(), action.answer.trim(), action.now);
      return { ...state, cards: [...state.cards, card] };
    }
    case 'updateCard': {
      if (hasCardErrors(validateCard(action.question, action.answer))) return state;
      if (state.cards.some((c) => c.id === action.id && c.cloze)) return state;
      const question = action.question.trim();
      const answer = action.answer.trim();
      return { ...state, cards: state.cards.map((c) => (c.id === action.id ? { ...c, question, answer } : c)) };
    }
    case 'deleteCard': {
      const target = state.cards.find((c) => c.id === action.id);
      if (target?.cloze) {
        const groupId = target.cloze.groupId;
        const group = state.cards.filter((c) => c.cloze?.groupId === groupId);
        const remaining = removeClozeCard(target, group);
        if (remaining === null) return state;
        const byId = new Map(remaining.map((c) => [c.id, c]));
        return {
          ...state,
          cards: state.cards.filter((c) => c.id !== action.id).map((c) => byId.get(c.id) ?? c),
          session: removeCardsFromSession(state.session, [action.id], action.now),
        };
      }
      return {
        ...state,
        cards: state.cards.filter((c) => c.id !== action.id),
        session: state.session ? removeCardFromSession(state.session, action.id, action.now) : null,
      };
    }
    case 'setIntervalUnit':
      return { ...state, settings: { ...state.settings, intervalUnit: action.unit } };
    case 'startSession': {
      if (activeSession(state.session) !== null) return state;
      const session = createSession(action.deckId, action.mode, state.cards, action.now);
      return session === null ? state : { ...state, session };
    }
    case 'answer': {
      const { session } = state;
      const card = state.cards.find((c) => c.id === action.cardId);
      if (!session || !card) return state;
      const result = recordAnswer(session, card, action.correct, action.timedOut, action.now, state.settings.intervalUnit);
      return result === null ? state : applyResult(state, result);
    }
    case 'undoAnswer': {
      const result = state.session ? undoLastAnswer(state.session, state.cards) : null;
      return result === null ? state : applyResult(state, result);
    }
    case 'redoAnswer': {
      const result = state.session ? redoAnswer(state.session, state.cards, action.answer, action.now) : null;
      return result === null ? state : applyResult(state, result);
    }
    case 'saveCloze': {
      if (!state.decks.some((d) => d.id === action.deckId)) return state;
      const existing = state.cards.filter((c) => c.cloze?.groupId === action.groupId);
      const built = buildClozeCards(action.text, existing, action.deckId, action.groupId, action.ids, action.now);
      if (built === null) return state;
      const keptIds = new Set(built.map((c) => c.id));
      const removed = existing.filter((c) => !keptIds.has(c.id)).map((c) => c.id);
      return {
        ...state,
        cards: [...state.cards.filter((c) => c.cloze?.groupId !== action.groupId), ...built],
        session: removeCardsFromSession(state.session, removed, action.now),
      };
    }
    case 'deleteCloze': {
      const removed = state.cards.filter((c) => c.cloze?.groupId === action.groupId).map((c) => c.id);
      return {
        ...state,
        cards: state.cards.filter((c) => c.cloze?.groupId !== action.groupId),
        session: removeCardsFromSession(state.session, removed, action.now),
      };
    }
    case 'finishSession':
      return state.session ? { ...state, session: finishSession(state.session, action.now) } : state;
    case 'discardSession':
      return { ...state, session: null };
    case 'replaceAll':
      return { ...state, decks: action.decks, cards: action.cards, session: null };
  }
}

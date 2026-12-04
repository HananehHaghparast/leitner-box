import type { AppData, Deck, Flashcard, IntervalUnit } from '../types';
import { createCard } from '../logic/leitner';
import { hasCardErrors, validateCard, validateDeckName } from '../logic/validation';

export type Action =
  | { type: 'addDeck'; id: string; name: string }
  | { type: 'renameDeck'; id: string; name: string }
  | { type: 'deleteDeck'; id: string }
  | { type: 'addCard'; id: string; deckId: string; question: string; answer: string; now: number }
  | { type: 'updateCard'; id: string; question: string; answer: string }
  | { type: 'deleteCard'; id: string; now: number }
  | { type: 'setIntervalUnit'; unit: IntervalUnit }
  | { type: 'replaceAll'; decks: Deck[]; cards: Flashcard[] };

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
      const question = action.question.trim();
      const answer = action.answer.trim();
      return { ...state, cards: state.cards.map((c) => (c.id === action.id ? { ...c, question, answer } : c)) };
    }
    case 'deleteCard':
      return {
        ...state,
        cards: state.cards.filter((c) => c.id !== action.id),
      };
    case 'setIntervalUnit':
      return { ...state, settings: { ...state.settings, intervalUnit: action.unit } };
    case 'replaceAll':
      return { ...state, decks: action.decks, cards: action.cards, session: null };
  }
}

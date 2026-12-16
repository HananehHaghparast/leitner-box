import { useSyncExternalStore } from 'react';

export type Route =
  | { name: 'decks' }
  | { name: 'deck'; id: string }
  | { name: 'study'; deckId: string }
  | { name: 'quiz'; deckId: string }
  | { name: 'cards' }
  | { name: 'settings' }
  | { name: 'notFound' };

function safeDecode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

export function parseRoute(hash: string): Route {
  const [first, second] = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (first === undefined) return { name: 'decks' };
  if (first === 'deck' && second) return { name: 'deck', id: safeDecode(second) };
  if (first === 'study' && second) return { name: 'study', deckId: safeDecode(second) };
  if (first === 'quiz' && second) return { name: 'quiz', deckId: safeDecode(second) };
  if (first === 'cards') return { name: 'cards' };
  if (first === 'settings') return { name: 'settings' };
  return { name: 'notFound' };
}

function subscribe(callback: () => void): () => void {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}

export function deckPath(id: string): string {
  return `#/deck/${encodeURIComponent(id)}`;
}

export function studyPath(deckId: string): string {
  return `#/study/${encodeURIComponent(deckId)}`;
}

export function quizPath(deckId: string): string {
  return `#/quiz/${encodeURIComponent(deckId)}`;
}

export function navigate(path: string): void {
  window.location.hash = path;
}

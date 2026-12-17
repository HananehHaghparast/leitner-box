import { clozeIndex, parseCloze as parseClozeSource } from '../logic/cloze';
import { nextBox } from '../logic/leitner';
import type { AppData, BoxNumber, ClozeInfo, Deck, Flashcard, Session, SessionAnswer, Settings } from '../types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && Number.isFinite(new Date(value).getTime());
}

export function parseBox(value: unknown): BoxNumber | null {
  switch (value) {
    case 1:
      return 1;
    case 2:
      return 2;
    case 3:
      return 3;
    case 4:
      return 4;
    case 5:
      return 5;
    default:
      return null;
  }
}

export function parseDeck(value: unknown): Deck | null {
  if (!isRecord(value)) return null;
  const { id, name } = value;
  if (!isNonEmptyString(id) || !isNonEmptyString(name)) return null;
  return { id, name };
}

function parseCloze(value: unknown): ClozeInfo | null {
  if (!isRecord(value)) return null;
  const { groupId, blank, source } = value;
  if (!isNonEmptyString(groupId) || !isNonEmptyString(blank) || !isNonEmptyString(source)) return null;
  return { groupId, blank, source };
}

export function parseCard(value: unknown): Flashcard | null {
  if (!isRecord(value)) return null;
  const { id, deckId, question, answer, nextReview } = value;
  const box = parseBox(value.box);
  if (!isNonEmptyString(id) || !isNonEmptyString(deckId)) return null;
  if (!isNonEmptyString(question) || !isNonEmptyString(answer)) return null;
  if (box === null || !isTimestamp(nextReview)) return null;
  if (value.cloze === undefined) return { id, deckId, question, answer, box, nextReview };
  const cloze = parseCloze(value.cloze);
  if (cloze === null) return null;
  const card = { id, deckId, question, answer, box, nextReview, cloze };
  return clozeIndex(card) < 0 ? null : card;
}

function parseAnswer(value: unknown): SessionAnswer | null {
  if (!isRecord(value)) return null;
  const { cardId, correct, timedOut, fromNextReview, toNextReview } = value;
  const fromBox = parseBox(value.fromBox);
  const toBox = parseBox(value.toBox);
  if (!isNonEmptyString(cardId) || typeof correct !== 'boolean' || typeof timedOut !== 'boolean') return null;
  if (fromBox === null || toBox === null || !isTimestamp(fromNextReview) || !isTimestamp(toNextReview)) return null;
  return { cardId, correct, timedOut, fromBox, fromNextReview, toBox, toNextReview };
}

export function parseSettings(value: unknown): Settings {
  const unit = isRecord(value) ? value.intervalUnit : undefined;
  return { intervalUnit: unit === 'minute' ? 'minute' : 'day' };
}

function parseSession(value: unknown, decks: readonly Deck[], cards: readonly Flashcard[]): Session | null {
  if (!isRecord(value)) return null;
  const { deckId, queue, answers, startedAt, finishedAt } = value;
  const mode = value.mode === 'timed' ? 'timed' : value.mode === 'normal' ? 'normal' : null;
  if (mode === null || !isNonEmptyString(deckId) || !decks.some((d) => d.id === deckId)) return null;
  if (!isTimestamp(startedAt) || !(finishedAt === null || isTimestamp(finishedAt))) return null;
  if (!Array.isArray(queue) || !Array.isArray(answers)) return null;

  const queueIds: string[] = [];
  for (const id of queue) {
    if (!isNonEmptyString(id) || queueIds.includes(id)) return null;
    if (!cards.some((c) => c.id === id && c.deckId === deckId)) return null;
    queueIds.push(id);
  }
  const parsedAnswers: SessionAnswer[] = [];
  for (const raw of answers) {
    const answer = parseAnswer(raw);
    if (answer === null) return null;
    parsedAnswers.push(answer);
  }
  if (parsedAnswers.length > queueIds.length) return null;
  if (parsedAnswers.some((a, i) => a.cardId !== queueIds[i])) return null;
  if (finishedAt === null && parsedAnswers.length >= queueIds.length) return null;
  if (parsedAnswers.some((a) => (a.timedOut && (a.correct || mode !== 'timed')) || a.toBox !== nextBox(a.fromBox, a.correct))) return null;
  return { deckId, mode, queue: queueIds, answers: parsedAnswers, startedAt, finishedAt };
}

function parseList<T>(value: unknown, parseItem: (item: unknown) => T | null): { items: T[]; dropped: number } {
  if (value === undefined) return { items: [], dropped: 0 };
  if (!Array.isArray(value)) return { items: [], dropped: 1 };
  const items: T[] = [];
  let dropped = 0;
  for (const raw of value) {
    const item = parseItem(raw);
    if (item === null) dropped += 1;
    else items.push(item);
  }
  return { items, dropped };
}

export interface ParsedCollections {
  decks: Deck[];
  cards: Flashcard[];
  /** تعداد موردهای نامعتبر، تکراری یا بی‌صاحب که کنار گذاشته شدند */
  dropped: number;
}

export function parseCollections(rawDecks: unknown, rawCards: unknown): ParsedCollections {
  const parsedDecks = parseList(rawDecks, parseDeck);
  const parsedCards = parseList(rawCards, parseCard);
  let dropped = parsedDecks.dropped + parsedCards.dropped;

  const decks: Deck[] = [];
  const deckIds = new Set<string>();
  const deckNames = new Set<string>();
  for (const deck of parsedDecks.items) {
    const nameKey = deck.name.trim().toLocaleLowerCase();
    if (deckIds.has(deck.id) || deckNames.has(nameKey)) {
      dropped += 1;
      continue;
    }
    deckIds.add(deck.id);
    deckNames.add(nameKey);
    decks.push(deck);
  }

  const cards: Flashcard[] = [];
  const cardIds = new Set<string>();
  for (const card of parsedCards.items) {
    if (cardIds.has(card.id) || !deckIds.has(card.deckId)) {
      dropped += 1;
      continue;
    }
    cardIds.add(card.id);
    cards.push(card);
  }
  // یک گروه باید دقیقاً یک کارت برای هر جای خالی داشته باشد؛ گروه ناقص یا ناسازگار بازیابی نمی‌شود.
  const groups = new Map<string, Flashcard[]>();
  for (const card of cards) {
    if (!card.cloze) continue;
    const group = groups.get(card.cloze.groupId) ?? [];
    group.push(card);
    groups.set(card.cloze.groupId, group);
  }
  const invalidGroups = new Set<string>();
  for (const [id, group] of groups) {
    const first = group[0];
    if (!first?.cloze) continue;
    const source = first.cloze.source;
    const parsed = parseClozeSource(source);
    if (!parsed.ok || group.length !== parsed.blanks.length ||
        group.some((c) => c.deckId !== first.deckId || c.cloze?.source !== source) ||
        new Set(group.map(clozeIndex)).size !== group.length) {
      invalidGroups.add(id);
      dropped += group.length;
    }
  }
  return { decks, cards: cards.filter((c) => !c.cloze || !invalidGroups.has(c.cloze.groupId)), dropped };
}

export interface ParsedAppData {
  data: AppData;
  dropped: number;
}

/** داده ذخیره‌شده را با کنار گذاشتن موارد خراب بازیابی می‌کند؛ برای ساختار کاملاً نامعتبر null. */
export function parseAppData(raw: unknown): ParsedAppData | null {
  if (!isRecord(raw)) return null;
  const { decks, cards, dropped } = parseCollections(raw.decks, raw.cards);
  const hasSession = raw.session !== undefined && raw.session !== null;
  const session = hasSession ? parseSession(raw.session, decks, cards) : null;
  return {
    data: { version: 1, decks, cards, settings: parseSettings(raw.settings), session },
    dropped: dropped + (hasSession && session === null ? 1 : 0),
  };
}

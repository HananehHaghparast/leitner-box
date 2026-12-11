import type { AppData, Deck, Flashcard } from '../types';
import { isRecord, parseCollections } from '../storage/schema';

const FORMAT = 'leitner-box';

export function exportJson(data: AppData): string {
  return JSON.stringify({ format: FORMAT, version: 1, decks: data.decks, cards: data.cards }, null, 2);
}

export type ImportResult = { ok: true; decks: Deck[]; cards: Flashcard[] } | { ok: false; error: string };

/** سخت‌گیرانه: اگر حتی یک مورد نامعتبر باشد، کل فایل رد می‌شود. */
export function parseImport(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'فایل، JSON معتبر نیست.' };
  }
  if (!isRecord(json) || json.format !== FORMAT || json.version !== 1) {
    return { ok: false, error: 'این فایل خروجی این برنامه نیست.' };
  }
  if (!Array.isArray(json.decks) || !Array.isArray(json.cards)) {
    return { ok: false, error: 'فهرست مجموعه‌ها یا کارت‌ها در فایل نیست.' };
  }
  const { decks, cards, dropped } = parseCollections(json.decks, json.cards);
  if (dropped > 0) return { ok: false, error: `${dropped} مورد در فایل نامعتبر یا ناسازگار است.` };
  return { ok: true, decks, cards };
}

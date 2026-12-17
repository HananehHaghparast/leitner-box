import type { Flashcard } from '../types';

export type ClozeParse = { ok: true; blanks: string[] } | { ok: false; error: string };

const BLANK = /\[\[([^\[\]]*)\]\]/g;

/** متن را بررسی می‌کند و عبارت‌های داخل [[ ]] را به ترتیب برمی‌گرداند. */
export function parseCloze(text: string): ClozeParse {
  const blanks: string[] = [];
  for (const match of text.matchAll(BLANK)) {
    const blank = (match[1] ?? '').trim();
    if (text[match.index - 1] === '[' || text[match.index + match[0].length] === ']') {
      return { ok: false, error: 'هر جای خالی باید دقیقاً با دو کروشه در هر طرف مشخص شود.' };
    }
    if (blank === '') return { ok: false, error: 'جای خالی نباید بدون متن باشد.' };
    blanks.push(blank);
  }
  if (/\[\[|\]\]/.test(text.replace(BLANK, ''))) return { ok: false, error: 'یک جای خالی بسته نشده است.' };
  if (blanks.length === 0) return { ok: false, error: 'متن باید دست‌کم یک جای خالی به شکل [[متن]] داشته باشد.' };
  return { ok: true, blanks };
}

/** سوال کارت: فقط جای خالی شماره hiddenIndex پنهان است. */
export function renderQuestion(text: string, hiddenIndex: number): string {
  let index = -1;
  return text.replace(BLANK, (_match, inner: string) => {
    index += 1;
    return index === hiddenIndex ? '[...]' : inner.trim();
  });
}

interface Slot { blank: string; start: number; end: number; plainStart: number; question: string }

function describe(text: string): { plain: string; slots: Slot[] } {
  let plain = '';
  let cursor = 0;
  const slots: Slot[] = [];
  for (const match of text.matchAll(BLANK)) {
    const start = match.index;
    const end = start + match[0].length;
    const blank = (match[1] ?? '').trim();
    plain += text.slice(cursor, start);
    slots.push({ blank, start, end, plainStart: plain.length, question: renderQuestion(text, slots.length) });
    plain += blank;
    cursor = end;
  }
  return { plain: plain + text.slice(cursor), slots };
}

/** شماره جای خالی از متن و سوال، بدون وابستگی به ترتیب کارت‌ها در فایل JSON. */
export function clozeIndex(card: Flashcard): number {
  const cloze = card.cloze;
  if (!cloze || card.answer !== cloze.blank) return -1;
  const parsed = parseCloze(cloze.source);
  if (!parsed.ok) return -1;
  return parsed.blanks.findIndex((blank, i) => blank === card.answer && renderQuestion(cloze.source, i) === card.question);
}

function commonPrefix(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
}

function commonSuffix(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[a.length - i - 1] === b[b.length - i - 1]) i += 1;
  return i;
}

/** کارت‌های باقی‌مانده را با موقعیت متن و بافت اطراف عبارت‌های تکراری تطبیق می‌دهد. */
export function buildClozeCards(
  text: string,
  existing: readonly Flashcard[],
  deckId: string,
  groupId: string,
  ids: readonly string[],
  now: number,
): Flashcard[] | null {
  const source = text.trim();
  if (!parseCloze(source).ok) return null;
  const next = describe(source);
  const previous = describe(existing[0]?.cloze?.source ?? '');
  const pool = existing.flatMap((card) => {
    const slot = previous.slots[clozeIndex(card)];
    return slot ? [{ card, slot }] : [];
  });
  const matched = new Map<number, Flashcard>();
  const candidates: { index: number; old: number; score: number }[] = [];
  const samePlain = previous.plain === next.plain;
  for (const [index, slot] of next.slots.entries()) {
    for (const [old, entry] of pool.entries()) {
      if (slot.blank !== entry.slot.blank) continue;
      if (samePlain && slot.plainStart !== entry.slot.plainStart) continue;
      const left = commonSuffix(previous.plain.slice(0, entry.slot.plainStart), next.plain.slice(0, slot.plainStart));
      const right = commonPrefix(previous.plain.slice(entry.slot.plainStart + slot.blank.length), next.plain.slice(slot.plainStart + slot.blank.length));
      const score = left + right + (slot.question === entry.slot.question ? previous.plain.length + next.plain.length + 1 : 0);
      candidates.push({ index, old, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.index - b.index || a.old - b.old);
  const used = new Set<number>();
  for (const candidate of candidates) {
    const entry = pool[candidate.old];
    if (!entry || used.has(candidate.old) || matched.has(candidate.index)) continue;
    matched.set(candidate.index, entry.card);
    used.add(candidate.old);
  }
  const spare = [...ids];
  const result: Flashcard[] = [];
  for (const [index, slot] of next.slots.entries()) {
    const { blank, question } = slot;
    const cloze = { groupId, blank, source };
    const old = matched.get(index);
    if (old) result.push({ ...old, question, answer: blank, cloze });
    else {
      const id = spare.shift();
      if (id === undefined) return null;
      result.push({ id, deckId, question, answer: blank, box: 1, nextReview: now, cloze });
    }
  }
  return result;
}

/** حذف یک جای خالی یعنی برداشتن نشانه‌های آن، نه حذف خود عبارت از جمله. */
export function removeClozeCard(card: Flashcard, group: readonly Flashcard[]): Flashcard[] | null {
  if (!card.cloze) return null;
  const { source, groupId } = card.cloze;
  const slot = describe(source).slots[clozeIndex(card)];
  if (!slot) return null;
  if (group.length === 1) return [];
  const text = source.slice(0, slot.start) + slot.blank + source.slice(slot.end);
  return buildClozeCards(text, group.filter((c) => c.id !== card.id), card.deckId, groupId, [], 0);
}

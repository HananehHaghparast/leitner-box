import type { Flashcard } from '../types';

export type ClozeParse = { ok: true; blanks: string[] } | { ok: false; error: string };

const BLANK = /\[\[([^[\]]*)\]\]/g;

/** متن را بررسی می‌کند و عبارت‌های داخل [[ ]] را به ترتیب برمی‌گرداند. */
export function parseCloze(text: string): ClozeParse {
  const blanks: string[] = [];
  for (const match of text.matchAll(BLANK)) {
    const blank = (match[1] ?? '').trim();
    if (blank === '') return { ok: false, error: 'جای خالی نباید بدون متن باشد.' };
    blanks.push(blank);
  }
  if (/\[\[|\]\]/.test(text.replace(BLANK, ''))) return { ok: false, error: 'یک جای خالی بسته نشده است.' };
  if (blanks.length === 0) return { ok: false, error: 'متن باید دست‌کم یک جای خالی به شکل [[متن]] داشته باشد.' };
  return { ok: true, blanks };
}

/** سوال کارت: فقط جای خالی شماره hiddenIndex پنهان است و بقیه به‌صورت متن عادی دیده می‌شوند. */
function renderQuestion(text: string, hiddenIndex: number): string {
  let index = -1;
  return text.replace(BLANK, (_match, inner: string) => {
    index += 1;
    return index === hiddenIndex ? '[...]' : inner.trim();
  });
}

/**
 * کارت‌های یک گروه جای‌خالی را از متن می‌سازد. کارت قدیمی با همان عبارت پنهان‌شده
 * (جعبه و زمان مرورش) حفظ می‌شود؛ عبارت تازه کارت تازه می‌گیرد و عبارت حذف‌شده کارتش را از دست می‌دهد.
 * ids شناسه‌های آماده برای کارت‌های تازه‌اند. اگر متن نامعتبر یا ids کم باشد null برمی‌گردد.
 */
export function buildClozeCards(
  text: string,
  existing: readonly Flashcard[],
  deckId: string,
  groupId: string,
  ids: readonly string[],
  now: number,
): Flashcard[] | null {
  const source = text.trim();
  const parsed = parseCloze(source);
  if (!parsed.ok) return null;
  const pool = [...existing];
  const spare = [...ids];
  const result: Flashcard[] = [];
  for (const [index, blank] of parsed.blanks.entries()) {
    const question = renderQuestion(source, index);
    const cloze = { groupId, blank, source };
    const at = pool.findIndex((c) => c.cloze?.blank === blank);
    const [old] = at === -1 ? [] : pool.splice(at, 1);
    if (old) {
      result.push({ ...old, question, answer: blank, cloze });
      continue;
    }
    const id = spare.shift();
    if (id === undefined) return null;
    result.push({ id, deckId, question, answer: blank, box: 1, nextReview: now, cloze });
  }
  return result;
}

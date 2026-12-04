import type { Deck } from '../types';

export function validateDeckName(name: string, decks: readonly Deck[], ignoreId?: string): string | null {
  const trimmed = name.trim();
  if (trimmed === '') return 'نام مجموعه نباید خالی باشد.';
  const key = trimmed.toLocaleLowerCase();
  const duplicate = decks.some((d) => d.id !== ignoreId && d.name.trim().toLocaleLowerCase() === key);
  return duplicate ? 'مجموعه‌ای با این نام وجود دارد.' : null;
}

export interface CardErrors {
  question: string | null;
  answer: string | null;
}

export function validateCard(question: string, answer: string): CardErrors {
  return {
    question: question.trim() === '' ? 'سوال نباید خالی باشد.' : null,
    answer: answer.trim() === '' ? 'پاسخ نباید خالی باشد.' : null,
  };
}

export function hasCardErrors(errors: CardErrors): boolean {
  return errors.question !== null || errors.answer !== null;
}

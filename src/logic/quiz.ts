export interface QuizResult {
  question: string;
  given: string;
  expected: string;
  correct: boolean;
}

/** فاصله‌های ابتدا و انتهای پاسخ نادیده گرفته می‌شود. */
export function checkTyped(given: string, expected: string): boolean {
  return given.trim() === expected.trim();
}

export function gradeQuiz(results: readonly QuizResult[]): { correct: number; wrong: number; mistakes: QuizResult[] } {
  const mistakes = results.filter((r) => !r.correct);
  return { correct: results.length - mistakes.length, wrong: mistakes.length, mistakes };
}

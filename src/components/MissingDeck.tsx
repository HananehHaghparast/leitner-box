import { EmptyState } from './EmptyState';

export function MissingDeck() {
  return (
    <EmptyState>
      مجموعه پیدا نشد. <a href="#/">بازگشت به مجموعه‌ها</a>
    </EmptyState>
  );
}

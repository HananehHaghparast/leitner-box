import { useState } from 'react';
import { CardItem } from '../components/CardItem';
import { EmptyState } from '../components/EmptyState';
import { useNow } from '../lib/hooks';
import { filterCards, type ReviewFilter } from '../logic/filter';
import { useStore } from '../state/store';

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: 'all', label: 'همه' },
  { value: 'due', label: 'سررسیدشده' },
  { value: 'notDue', label: 'سررسیدنشده' },
];

export function AllCardsPage() {
  const { data } = useStore();
  const now = useNow();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<ReviewFilter>('all');
  // نتیجه فیلتر هر بار از فهرست اصلی محاسبه می‌شود و در state نگه داشته نمی‌شود.
  const visible = filterCards(data.cards, query, status, now);

  return (
    <section>
      <h1>همه کارت‌ها</h1>
      <div className="row">
        <div className="field grow">
          <input dir="auto" type="search" value={query} placeholder="جست‌وجو در سوال و پاسخ" aria-label="جست‌وجو" onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select value={status} aria-label="فیلتر وضعیت مرور" onChange={(e) => setStatus(FILTERS.find((f) => f.value === e.target.value)?.value ?? 'all')}>
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>
      {data.cards.length === 0 ? (
        <EmptyState>هنوز کارتی وجود ندارد.</EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState>کارتی با این جست‌وجو و فیلتر پیدا نشد.</EmptyState>
      ) : (
        <ul className="list">
          {visible.map((card) => (
            <CardItem key={card.id} card={card} now={now} deckName={data.decks.find((d) => d.id === card.deckId)?.name} />
          ))}
        </ul>
      )}
    </section>
  );
}

import { CardItem } from '../components/CardItem';
import { EmptyState } from '../components/EmptyState';
import { useNow } from '../lib/hooks';
import { useStore } from '../state/store';

export function AllCardsPage() {
  const { data } = useStore();
  const now = useNow();
  return (
    <section>
      <h1>همه کارت‌ها</h1>
      {data.cards.length === 0 ? (
        <EmptyState>هنوز کارتی وجود ندارد.</EmptyState>
      ) : (
        <ul className="list">
          {data.cards.map((card) => (
            <CardItem key={card.id} card={card} now={now} deckName={data.decks.find((d) => d.id === card.deckId)?.name} />
          ))}
        </ul>
      )}
    </section>
  );
}

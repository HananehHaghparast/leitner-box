import { useState } from 'react';
import { CardCountLine } from '../components/CardCountLine';
import { CardForm } from '../components/CardForm';
import { CardItem } from '../components/CardItem';
import { EmptyState } from '../components/EmptyState';
import { newId } from '../lib/id';
import { useNow } from '../lib/hooks';
import { studyPath } from '../router';
import { useStore } from '../state/store';

export function DeckPage({ deckId }: { deckId: string }) {
  const { data, dispatch } = useStore();
  const now = useNow();
  const [editingId, setEditingId] = useState<string | null>(null);
  const deck = data.decks.find((d) => d.id === deckId);

  if (!deck) {
    return (
      <EmptyState>
        مجموعه پیدا نشد. <a href="#/">بازگشت به مجموعه‌ها</a>
      </EmptyState>
    );
  }
  const cards = data.cards.filter((c) => c.deckId === deckId);

  function remove(id: string) {
    if (window.confirm('این کارت حذف شود؟')) dispatch({ type: 'deleteCard', id, now: Date.now() });
  }

  return (
    <section>
      <a className="back" href="#/">
        ← مجموعه‌ها
      </a>
      <h1>{deck.name}</h1>
      <CardCountLine cards={cards} now={now} />
      <div className="row">
        <a className="btn primary" href={studyPath(deck.id)}>
          مطالعه
        </a>
      </div>

      <h2>کارت جدید</h2>
      <CardForm
        submitLabel="افزودن کارت"
        resetOnSubmit
        onSubmit={(question, answer) => dispatch({ type: 'addCard', id: newId(), deckId, question, answer, now: Date.now() })}
      />

      <h2>کارت‌ها</h2>
      {cards.length === 0 ? (
        <EmptyState>این مجموعه هنوز کارتی ندارد.</EmptyState>
      ) : (
        <ul className="list">
          {cards.map((card) =>
            editingId === card.id ? (
              <li key={card.id} className="item">
                <CardForm
                  initialQuestion={card.question}
                  initialAnswer={card.answer}
                  submitLabel="ذخیره"
                  onSubmit={(question, answer) => {
                    dispatch({ type: 'updateCard', id: card.id, question, answer });
                    setEditingId(null);
                  }}
                  onCancel={() => setEditingId(null)}
                />
              </li>
            ) : (
              <CardItem
                key={card.id}
                card={card}
                now={now}
                actions={
                  <>
                    <button className="btn small" onClick={() => setEditingId(card.id)}>
                      ویرایش
                    </button>
                    <button className="btn danger small" onClick={() => remove(card.id)}>
                      حذف
                    </button>
                  </>
                }
              />
            ),
          )}
        </ul>
      )}
    </section>
  );
}

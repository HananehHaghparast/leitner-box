import { useState } from 'react';
import { CardCountLine } from '../components/CardCountLine';
import { EmptyState } from '../components/EmptyState';
import { NameForm } from '../components/NameForm';
import { newId } from '../lib/id';
import { useNow } from '../lib/hooks';
import { validateDeckName } from '../logic/validation';
import { deckPath, studyPath } from '../router';
import { useStore } from '../state/store';

export function DecksPage() {
  const { data, dispatch } = useStore();
  const now = useNow();
  const [editingId, setEditingId] = useState<string | null>(null);

  function remove(id: string, name: string) {
    const ok = window.confirm(`مجموعه «${name}» با همه کارت‌ها و جلسه نیمه‌تمامش حذف شود؟`);
    if (ok) dispatch({ type: 'deleteDeck', id });
  }

  return (
    <section>
      <h1>مجموعه‌ها</h1>
      <NameForm
        submitLabel="ایجاد مجموعه"
        placeholder="نام مجموعه جدید"
        validate={(name) => validateDeckName(name, data.decks)}
        onSubmit={(name) => dispatch({ type: 'addDeck', id: newId(), name })}
      />
      {data.decks.length === 0 ? (
        <EmptyState>هنوز مجموعه‌ای ندارید. اولین مجموعه را بسازید.</EmptyState>
      ) : (
        <ul className="list">
          {data.decks.map((deck) => (
            <li key={deck.id} className="item">
              {editingId === deck.id ? (
                <NameForm
                  initial={deck.name}
                  submitLabel="ذخیره"
                  validate={(name) => validateDeckName(name, data.decks, deck.id)}
                  onSubmit={(name) => {
                    dispatch({ type: 'renameDeck', id: deck.id, name });
                    setEditingId(null);
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="item-main">
                    <a className="item-title" href={deckPath(deck.id)}>
                      {deck.name}
                    </a>
                    <CardCountLine cards={data.cards.filter((c) => c.deckId === deck.id)} now={now} />
                  </div>
                  <div className="item-actions">
                    <a className="btn primary small" href={studyPath(deck.id)}>
                      مطالعه
                    </a>
                    <button className="btn small" onClick={() => setEditingId(deck.id)}>
                      ویرایش
                    </button>
                    <button className="btn danger small" onClick={() => remove(deck.id, deck.name)}>
                      حذف
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

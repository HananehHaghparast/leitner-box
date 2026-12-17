import { useState } from 'react';
import { CardCountLine } from '../components/CardCountLine';
import { CardForm } from '../components/CardForm';
import { CardItem } from '../components/CardItem';
import { ClozeForm } from '../components/ClozeForm';
import { EmptyState } from '../components/EmptyState';
import { MissingDeck } from '../components/MissingDeck';
import { newId } from '../lib/id';
import { useNow } from '../lib/hooks';
import { studyPath } from '../router';
import { useStore } from '../state/store';

export function DeckPage({ deckId }: { deckId: string }) {
  const { data, dispatch } = useStore();
  const now = useNow();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingGroup, setEditingGroup] = useState<string | null>(null);
  const deck = data.decks.find((d) => d.id === deckId);

  if (!deck) {
    return <MissingDeck />;
  }
  const cards = data.cards.filter((c) => c.deckId === deckId);
  const shownGroups = new Set<string>();

  function removeCard(id: string) {
    if (window.confirm('این کارت حذف شود؟')) dispatch({ type: 'deleteCard', id, now: Date.now() });
  }

  function removeGroup(groupId: string) {
    if (window.confirm('همه کارت‌های این متن جای‌خالی حذف شوند؟')) {
      dispatch({ type: 'deleteCloze', groupId, now: Date.now() });
    }
  }

  function saveCloze(groupId: string, text: string, blankCount: number) {
    const ids = Array.from({ length: blankCount }, () => newId());
    dispatch({ type: 'saveCloze', deckId, groupId, text, ids, now: Date.now() });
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

      <h2>کارت جای خالی جدید</h2>
      <ClozeForm submitLabel="ساخت کارت‌ها" resetOnSubmit onSubmit={(text, count) => saveCloze(newId(), text, count)} />

      <h2>کارت‌ها</h2>
      {cards.length === 0 ? (
        <EmptyState>این مجموعه هنوز کارتی ندارد.</EmptyState>
      ) : (
        <ul className="list">
          {cards.map((card) => {
            const groupId = card.cloze?.groupId;
            if (card.cloze && groupId !== undefined && editingGroup === groupId) {
              if (shownGroups.has(groupId)) return null;
              shownGroups.add(groupId);
              return (
                <li key={`group-${groupId}`} className="item">
                  <ClozeForm
                    initial={card.cloze.source}
                    submitLabel="ذخیره"
                    onSubmit={(text, count) => {
                      saveCloze(groupId, text, count);
                      setEditingGroup(null);
                    }}
                    onCancel={() => setEditingGroup(null)}
                  />
                </li>
              );
            }
            if (editingId === card.id) {
              return (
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
              );
            }
            return (
              <CardItem
                key={card.id}
                card={card}
                now={now}
                actions={
                  groupId !== undefined ? (
                    <>
                      <button className="btn small" onClick={() => setEditingGroup(groupId)}>
                        ویرایش متن
                      </button>
                      <button className="btn danger small" onClick={() => removeCard(card.id)}>
                        حذف این کارت
                      </button>
                      {cards.filter((c) => c.cloze?.groupId === groupId).length > 1 && (
                        <button className="btn danger small" onClick={() => removeGroup(groupId)}>
                          حذف همه جای‌خالی‌ها
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button className="btn small" onClick={() => setEditingId(card.id)}>
                        ویرایش
                      </button>
                      <button className="btn danger small" onClick={() => removeCard(card.id)}>
                        حذف
                      </button>
                    </>
                  )
                }
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}

import { useState, type FormEvent } from 'react';
import { EmptyState } from '../components/EmptyState';
import { formatNumber } from '../lib/format';
import { checkTyped, gradeQuiz, type QuizResult } from '../logic/quiz';
import { useStore } from '../state/store';
import type { Flashcard } from '../types';

function Quiz({ cards, onRestart }: { cards: readonly Flashcard[]; onRestart: () => void }) {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState<QuizResult | null>(null);
  const [results, setResults] = useState<QuizResult[]>([]);
  const card = cards[index];

  if (!card) {
    const grade = gradeQuiz(results);
    return (
      <section className="result">
        <h2>نتیجه آزمون</h2>
        <p>
          درست: {formatNumber(grade.correct)} · غلط: {formatNumber(grade.wrong)}
        </p>
        {grade.mistakes.length > 0 && (
          <ul className="list">
            {grade.mistakes.map((m, i) => (
              <li key={i} className="item">
                <div className="item-main">
                  <p className="q" dir="auto">{m.question}</p>
                  <p className="bad-text">پاسخ شما: <bdi dir="auto">{m.given === '' ? '(خالی)' : m.given}</bdi></p>
                  <p className="ok-text">پاسخ درست: <bdi dir="auto">{m.expected}</bdi></p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="row">
          <button className="btn primary" onClick={onRestart}>
            آزمون دوباره
          </button>
          <a className="btn" href="#/">
            بازگشت
          </a>
        </div>
      </section>
    );
  }

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!card || checked !== null) return;
    setChecked({ question: card.question, given: input.trim(), expected: card.answer, correct: checkTyped(input, card.answer) });
  }

  function next() {
    if (checked === null) return;
    setResults((r) => [...r, checked]);
    setChecked(null);
    setInput('');
    setIndex((i) => i + 1);
  }

  return (
    <section className="study">
      <p className="muted">
        سوال {formatNumber(index + 1)} از {formatNumber(cards.length)}
      </p>
      <form className="study-card" onSubmit={check}>
        <p className="study-q" dir="auto">{card.question}</p>
        <input dir="auto" value={input} readOnly={checked !== null} placeholder="پاسخ را بنویسید" aria-label="پاسخ" autoFocus onChange={(e) => setInput(e.target.value)} />
        {checked === null ? (
          <div className="row center">
            <button type="submit" className="btn primary">
              بررسی
            </button>
          </div>
        ) : (
          <>
            <p className={checked.correct ? 'ok-text' : 'bad-text'}>{checked.correct ? 'درست بود.' : 'غلط بود.'}</p>
            <p className="study-a">پاسخ درست: <bdi dir="auto">{checked.expected}</bdi></p>
            <div className="row center">
              <button type="button" className="btn primary" onClick={next}>
                {index + 1 === cards.length ? 'پایان' : 'بعدی'}
              </button>
            </div>
          </>
        )}
      </form>
    </section>
  );
}

export function QuizPage({ deckId }: { deckId: string }) {
  const { data } = useStore();
  const [round, setRound] = useState(0);
  const deck = data.decks.find((d) => d.id === deckId);
  const cards = data.cards.filter((c) => c.deckId === deckId);

  if (!deck || cards.length === 0) {
    return (
      <EmptyState>
        مجموعه‌ای با کارت پیدا نشد. <a href="#/">بازگشت</a>
      </EmptyState>
    );
  }
  return (
    <section>
      <a className="back" href="#/">
        ← مجموعه‌ها
      </a>
      <h1>آزمون: {deck.name}</h1>
      <Quiz key={round} cards={cards} onRestart={() => setRound((r) => r + 1)} />
    </section>
  );
}

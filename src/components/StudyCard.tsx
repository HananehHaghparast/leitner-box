import { useState } from 'react';
import type { Flashcard } from '../types';

interface Props {
  card: Flashcard;
  onAnswer: (correct: boolean) => void;
}

/** فقط دو حالت دارد: سوال، یا سوال و پاسخ. با key=card.id برای هر کارت از نو ساخته می‌شود. */
export function StudyCard({ card, onAnswer }: Props) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="study-card">
      <p className="study-q" dir="auto">{card.question}</p>
      {revealed ? (
        <>
          <p className="study-a" dir="auto">{card.answer}</p>
          <div className="row center">
            <button className="btn ok" onClick={() => onAnswer(true)}>
              بلد بودم
            </button>
            <button className="btn bad" onClick={() => onAnswer(false)}>
              بلد نبودم
            </button>
          </div>
        </>
      ) : (
        <div className="row center">
          <button className="btn primary" onClick={() => setRevealed(true)}>
            نمایش پاسخ
          </button>
        </div>
      )}
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { hasCardErrors, validateCard, type CardErrors } from '../logic/validation';

interface Props {
  initialQuestion?: string;
  initialAnswer?: string;
  submitLabel: string;
  resetOnSubmit?: boolean;
  onSubmit: (question: string, answer: string) => void;
  onCancel?: () => void;
}

export function CardForm({ initialQuestion = '', initialAnswer = '', submitLabel, resetOnSubmit, onSubmit, onCancel }: Props) {
  const [question, setQuestion] = useState(initialQuestion);
  const [answer, setAnswer] = useState(initialAnswer);
  const [errors, setErrors] = useState<CardErrors>({ question: null, answer: null });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateCard(question, answer);
    setErrors(found);
    if (hasCardErrors(found)) return;
    onSubmit(question.trim(), answer.trim());
    if (resetOnSubmit) {
      setQuestion('');
      setAnswer('');
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label>
          سوال
          <textarea dir="auto" rows={2} value={question} aria-invalid={errors.question !== null} onChange={(e) => setQuestion(e.target.value)} />
        </label>
        {errors.question !== null && <p className="error">{errors.question}</p>}
      </div>
      <div className="field">
        <label>
          پاسخ
          <textarea dir="auto" rows={2} value={answer} aria-invalid={errors.answer !== null} onChange={(e) => setAnswer(e.target.value)} />
        </label>
        {errors.answer !== null && <p className="error">{errors.answer}</p>}
      </div>
      <div className="row">
        <button type="submit" className="btn primary">
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            انصراف
          </button>
        )}
      </div>
    </form>
  );
}

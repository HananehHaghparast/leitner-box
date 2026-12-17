import { useState, type FormEvent } from 'react';
import { parseCloze } from '../logic/cloze';

interface Props {
  initial?: string;
  submitLabel: string;
  resetOnSubmit?: boolean;
  onSubmit: (text: string, blankCount: number) => void;
  onCancel?: () => void;
}

export function ClozeForm({ initial = '', submitLabel, resetOnSubmit, onSubmit, onCancel }: Props) {
  const [text, setText] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseCloze(text.trim());
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    onSubmit(text.trim(), parsed.blanks.length);
    if (resetOnSubmit) setText('');
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label>
          متن با جای خالی، مثل «پایتخت ایران [[تهران]] است»
          <textarea dir="auto" rows={3} value={text} aria-invalid={error !== null} onChange={(e) => setText(e.target.value)} />
        </label>
        {error !== null && <p className="error">{error}</p>}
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

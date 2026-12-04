import { useState, type FormEvent } from 'react';

interface Props {
  initial?: string;
  submitLabel: string;
  placeholder?: string;
  validate: (name: string) => string | null;
  onSubmit: (name: string) => void;
  onCancel?: () => void;
}

export function NameForm({ initial = '', submitLabel, placeholder, validate, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validate(name);
    setError(problem);
    if (problem !== null) return;
    onSubmit(name.trim());
    if (initial === '') setName('');
  }

  return (
    <form className="form row" onSubmit={handleSubmit} noValidate>
      <div className="field grow">
        <input
          value={name}
          placeholder={placeholder}
          aria-label="نام مجموعه"
          aria-invalid={error !== null}
          onChange={(e) => setName(e.target.value)}
        />
        {error !== null && <p className="error">{error}</p>}
      </div>
      <button type="submit" className="btn primary">
        {submitLabel}
      </button>
      {onCancel && (
        <button type="button" className="btn" onClick={onCancel}>
          انصراف
        </button>
      )}
    </form>
  );
}

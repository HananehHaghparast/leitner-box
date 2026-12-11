import { useState, type ChangeEvent } from 'react';
import { exportJson, parseImport } from '../logic/exchange';
import { useStore } from '../state/store';

interface Message {
  kind: 'ok' | 'error';
  text: string;
}

export function DataTransfer() {
  const { data, dispatch } = useStore();
  const [message, setMessage] = useState<Message | null>(null);

  function download() {
    const blob = new Blob([exportJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'leitner-box.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ kind: 'error', text: 'خواندن فایل ممکن نشد.' });
      input.value = '';
      return;
    }
    const result = parseImport(text);
    if (!result.ok) {
      setMessage({ kind: 'error', text: `ورود ناموفق بود؛ داده فعلی تغییری نکرد. ${result.error}` });
    } else if (window.confirm('با ورود فایل، همه مجموعه‌ها و کارت‌های فعلی جایگزین می‌شوند. ادامه می‌دهید؟')) {
      dispatch({ type: 'replaceAll', decks: result.decks, cards: result.cards });
      setMessage({ kind: 'ok', text: `${result.decks.length} مجموعه و ${result.cards.length} کارت وارد شد.` });
    }
    input.value = '';
  }

  return (
    <section>
      <h2>خروجی و ورودی</h2>
      <div className="row">
        <button className="btn" onClick={download}>
          خروجی JSON
        </button>
        <label className="btn">
          ورود از فایل JSON
          <input type="file" accept="application/json,.json" hidden onChange={(e) => void handleFile(e)} />
        </label>
      </div>
      {message !== null && (
        <p className={message.kind === 'error' ? 'error' : 'ok-text'} role="status">
          {message.text}
        </p>
      )}
    </section>
  );
}

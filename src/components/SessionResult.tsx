import { formatDuration, formatNumber } from '../lib/format';
import type { SessionSummary } from '../logic/session';

interface Props {
  summary: SessionSummary;
  timed: boolean;
  onClose: () => void;
}

export function SessionResult({ summary, timed, onClose }: Props) {
  const rows: [string, string][] = [
    ['پاسخ درست', formatNumber(summary.correct)],
    ['پاسخ غلط', formatNumber(summary.wrong)],
    ['درصد موفقیت', `${formatNumber(summary.successPercent)}٪`],
    ['مدت جلسه', formatDuration(summary.durationMs)],
    ['کارت‌هایی که جعبه‌شان تغییر کرد', formatNumber(summary.boxChanged)],
  ];
  if (timed) rows.push(['کارت‌های بی‌پاسخ (تمام‌شدن زمان)', formatNumber(summary.timedOut)]);
  return (
    <section className="result">
      <h2>نتیجه جلسه</h2>
      <p className="muted">
        {formatNumber(summary.answered)} از {formatNumber(summary.total)} کارت پاسخ داده شد.
      </p>
      <dl className="stats">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <button className="btn primary" onClick={onClose}>
        بستن
      </button>
    </section>
  );
}

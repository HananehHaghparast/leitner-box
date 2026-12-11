import { DataTransfer } from '../components/DataTransfer';
import { useStore } from '../state/store';
import type { IntervalUnit } from '../types';

const OPTIONS: { value: IntervalUnit; label: string }[] = [
  { value: 'day', label: 'روز (حالت عادی)' },
  { value: 'minute', label: 'دقیقه (حالت آزمایشی)' },
];

export function SettingsPage() {
  const { data, dispatch } = useStore();
  return (
    <section>
      <h1>تنظیمات</h1>
      <fieldset className="form">
        <legend>واحد فاصله مرور</legend>
        <p className="muted">فاصله جعبه‌های ۱ تا ۵ به ترتیب ۱، ۲، ۴، ۸ و ۱۶ واحد است. تغییر واحد فقط روی پاسخ‌های بعدی اثر دارد.</p>
        {OPTIONS.map((option) => (
          <label key={option.value} className="radio">
            <input
              type="radio"
              name="interval-unit"
              checked={data.settings.intervalUnit === option.value}
              onChange={() => dispatch({ type: 'setIntervalUnit', unit: option.value })}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <DataTransfer />
    </section>
  );
}

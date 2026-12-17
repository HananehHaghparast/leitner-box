import { useEffect, useState } from 'react';

/** فقط نمایش زمان باقی‌مانده؛ پایان مهلت در StoreProvider ثبت می‌شود. */
export function useDeadline(deadline: number | null, durationMs: number): number {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => setTick((n) => n + 1);
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [deadline]);
  return deadline === null ? durationMs : Math.max(0, Math.min(durationMs, deadline - Date.now()));
}

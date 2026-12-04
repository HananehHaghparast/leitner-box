import { useEffect, useState } from 'react';

/** زمان فعلی که هر چند ثانیه تازه می‌شود تا شمارنده‌های «آماده مرور» کهنه نشوند. */
export function useNow(intervalMs = 15_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

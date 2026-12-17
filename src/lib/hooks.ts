import { useEffect, useState } from 'react';

/** زمان فعلی که هر چند ثانیه تازه می‌شود تا شمارنده‌های «آماده مرور» کهنه نشوند. */
export function useNow(intervalMs = 15_000): number {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  // در بازنمایی ناشی از تغییر کارت هم زمان تازه است، نه فقط پس از تیک بعدی.
  return Date.now();
}

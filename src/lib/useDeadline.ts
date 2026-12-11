import { useEffect, useRef, useState } from 'react';

/**
 * شمارنده معکوس بر پایه «زمان پایان» مطلق (نه شمارش tick ها)، پس با تغییر تب یا کند شدن
 * تایمر مرورگر هم درست می‌ماند. با تغییر key از نو شروع می‌شود و cleanup هر دو شنونده را پاک می‌کند.
 * onExpire برای هر key حداکثر یک بار صدا زده می‌شود. مقدار برگشتی میلی‌ثانیه باقی‌مانده است.
 */
export function useDeadline(key: string, durationMs: number, enabled: boolean, onExpire: () => void): number {
  const [remaining, setRemaining] = useState(durationMs);
  const expireRef = useRef(onExpire);

  useEffect(() => {
    expireRef.current = onExpire;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const deadline = Date.now() + durationMs;
    let fired = false;
    setRemaining(durationMs);

    const tick = () => {
      const left = deadline - Date.now();
      if (left > 0) {
        setRemaining(left);
        return;
      }
      setRemaining(0);
      if (!fired) {
        fired = true;
        expireRef.current();
      }
    };

    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [key, durationMs, enabled]);

  return remaining;
}

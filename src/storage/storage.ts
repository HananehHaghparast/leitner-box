import type { AppData } from '../types';
import { parseAppData } from './schema';

const KEY = 'leitner-box:v1';
const BACKUP_KEY = 'leitner-box:v1:backup';

export function emptyData(): AppData {
  return { version: 1, decks: [], cards: [], settings: { intervalUnit: 'day' }, session: null };
}

export interface LoadResult {
  data: AppData;
  warning: string | null;
}

function backup(raw: string): void {
  try {
    localStorage.setItem(BACKUP_KEY, raw);
  } catch {
    // پشتیبان‌گیری اختیاری است
  }
}

export function loadData(): LoadResult {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return { data: emptyData(), warning: 'دسترسی به حافظه مرورگر ممکن نیست؛ تغییرات ذخیره نمی‌شوند.' };
  }
  if (raw === null) return { data: emptyData(), warning: null };

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    backup(raw);
    return { data: emptyData(), warning: 'داده ذخیره‌شده خراب بود و نادیده گرفته شد.' };
  }

  const parsed = parseAppData(json);
  if (parsed === null) {
    backup(raw);
    return { data: emptyData(), warning: 'داده ذخیره‌شده معتبر نبود و نادیده گرفته شد.' };
  }
  if (parsed.dropped > 0) {
    backup(raw);
    return { data: parsed.data, warning: `${parsed.dropped} مورد نامعتبر در داده ذخیره‌شده نادیده گرفته شد.` };
  }
  return { data: parsed.data, warning: null };
}

export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

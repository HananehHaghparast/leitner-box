import { describe, expect, it } from 'vitest';
import type { BoxNumber } from '../types';
import { buildClozeCards, parseCloze } from './cloze';

const BOX_3: BoxNumber = 3;

describe('تحلیل متن جای خالی', () => {
  it('متن نامعتبر را رد می‌کند', () => {
    expect(parseCloze('بدون جای خالی').ok).toBe(false);
    expect(parseCloze('باز [[مانده').ok).toBe(false);
    expect(parseCloze('بسته نشده ]]').ok).toBe(false);
    expect(parseCloze('خالی [[  ]]').ok).toBe(false);
  });

  it('عبارت‌ها را به ترتیب برمی‌گرداند', () => {
    const parsed = parseCloze('[[الف]] و [[ب]]');
    expect(parsed.ok && parsed.blanks).toEqual(['الف', 'ب']);
  });
});

describe('ساخت کارت‌های جای خالی', () => {
  it('در هر کارت فقط یک جای خالی پنهان است', () => {
    const cards = buildClozeCards('[[A]] و [[B]]', [], 'd', 'g', ['1', '2'], 5);
    expect(cards?.map((c) => c.question)).toEqual(['[...] و B', 'A و [...]']);
    expect(cards?.map((c) => c.answer)).toEqual(['A', 'B']);
  });

  it('ویرایش، وضعیت کارت‌های باقی‌مانده را حفظ می‌کند', () => {
    const first = buildClozeCards('[[A]] و [[B]]', [], 'd', 'g', ['1', '2'], 5) ?? [];
    const reviewed = first.map((c) => (c.answer === 'A' ? { ...c, box: BOX_3, nextReview: 99 } : c));
    const edited = buildClozeCards('[[A]] و [[C]]', reviewed, 'd', 'g', ['3', '4'], 50) ?? [];
    expect(edited.map((c) => c.answer)).toEqual(['A', 'C']);
    expect(edited[0]?.box).toBe(3);
    expect(edited[0]?.nextReview).toBe(99);
    expect(edited[1]?.box).toBe(1);
    expect(edited[1]?.nextReview).toBe(50);
  });
});

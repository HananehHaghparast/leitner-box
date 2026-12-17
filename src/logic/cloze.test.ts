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

describe('حالت‌های مرزی جای خالی', () => {
  it('جای خالی انگلیسی انتهای جمله و جای خالی‌های مجاور معتبرند', () => {
    expect(buildClozeCards('The capital is [[Berlin]]', [], 'd', 'g', ['1'], 5)?.[0]?.question).toBe('The capital is [...]');
    expect(parseCloze('[[A]][[B]]').ok).toBe(true);
    expect(parseCloze('[[[A]]]').ok).toBe(false);
    expect(parseCloze('[[A]]]').ok).toBe(false);
  });

  it('حذف اولین عبارت تکراری، وضعیت عبارت دوم را حفظ می‌کند', () => {
    const cards = buildClozeCards('[[A]] first, [[A]] second', [], 'd', 'g', ['one', 'two'], 5) ?? [];
    const reviewed = cards.map((c) => c.id === 'two' ? { ...c, box: BOX_3, nextReview: 99 } : c);
    const edited = buildClozeCards('A first, [[A]] second', reviewed, 'd', 'g', ['new'], 50);
    expect(edited?.map((c) => [c.id, c.box, c.nextReview])).toEqual([['two', 3, 99]]);
  });

  it('نشانه‌گذاری یک عبارت تکراری تازه، کارت قدیمی را جابه‌جا نمی‌کند', () => {
    const old = buildClozeCards('A first, [[A]] second', [], 'd', 'g', ['old'], 5) ?? [];
    const edited = buildClozeCards('[[A]] first, [[A]] second', old, 'd', 'g', ['new'], 50);
    expect(edited?.map((c) => c.id)).toEqual(['new', 'old']);
  });

  it('افزودن عبارت تکراری به ابتدای متن، کارت‌های قبلی را حفظ می‌کند', () => {
    const old = buildClozeCards('[[A]] first, [[A]] second', [], 'd', 'g', ['one', 'two'], 5) ?? [];
    const edited = buildClozeCards('[[A]] zero, [[A]] first, [[A]] second', old, 'd', 'g', ['new'], 50);
    expect(edited?.map((c) => c.id)).toEqual(['new', 'one', 'two']);
  });
});

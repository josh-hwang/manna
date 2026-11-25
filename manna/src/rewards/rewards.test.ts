import { describe, it, expect } from 'vitest';
import { worshipTitle, prayerTitle, qtTitle, heavenStage } from './rewards';

describe('worshipTitle', () => {
  it('maps attendance thresholds 10/50/100 to bronze/silver/gold', () => {
    expect(worshipTitle(9)).toBe('none');
    expect(worshipTitle(10)).toBe('bronze');
    expect(worshipTitle(49)).toBe('bronze');
    expect(worshipTitle(50)).toBe('silver');
    expect(worshipTitle(99)).toBe('silver');
    expect(worshipTitle(100)).toBe('gold');
  });
});

describe('prayerTitle', () => {
  it('maps prayer thresholds 30/150/300 to bronze/silver/gold', () => {
    expect(prayerTitle(29)).toBe('none');
    expect(prayerTitle(30)).toBe('bronze');
    expect(prayerTitle(150)).toBe('silver');
    expect(prayerTitle(300)).toBe('gold');
  });
});

describe('qtTitle', () => {
  it('maps QT thresholds 30/150/300 to bronze/silver/gold', () => {
    expect(qtTitle(0)).toBe('none');
    expect(qtTitle(29)).toBe('none');
    expect(qtTitle(30)).toBe('bronze');
    expect(qtTitle(149)).toBe('bronze');
    expect(qtTitle(150)).toBe('silver');
    expect(qtTitle(299)).toBe('silver');
    expect(qtTitle(300)).toBe('gold');
  });
});

describe('heavenStage', () => {
  it('starts at 씨앗 with next 100 and progress 0', () => {
    expect(heavenStage(0)).toEqual({ stage: '씨앗', next: 100, progress: 0 });
  });

  it('computes progress within the 새싹 stage (100 to 500)', () => {
    expect(heavenStage(250)).toEqual({ stage: '새싹', next: 500, progress: 0.375 });
  });

  it('reaches 면류관 with next null and progress 1', () => {
    expect(heavenStage(1500)).toEqual({ stage: '면류관', next: null, progress: 1 });
  });
});

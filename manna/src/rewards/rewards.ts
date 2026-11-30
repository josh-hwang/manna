export type Tier = 'none' | 'bronze' | 'silver' | 'gold';

export type HeavenStageName = '씨앗' | '새싹' | '열매' | '면류관';

export interface HeavenStage {
  stage: HeavenStageName;
  next: number | null;
  progress: number;
}

function tierFor(value: number, bronze: number, silver: number, gold: number): Tier {
  if (value >= gold) return 'gold';
  if (value >= silver) return 'silver';
  if (value >= bronze) return 'bronze';
  return 'none';
}

/** 예배왕 칭호: 출석 10 / 50 / 100 */
export function worshipTitle(attendance: number): Tier {
  return tierFor(attendance, 10, 50, 100);
}

/** 기도왕 칭호: 기도 30 / 150 / 300 */
export function prayerTitle(prayers: number): Tier {
  return tierFor(prayers, 30, 150, 300);
}

/** QT왕 칭호: QT 30 / 150 / 300 */
export function qtTitle(qts: number): Tier {
  return tierFor(qts, 30, 150, 300);
}

const HEAVEN_STAGES: { stage: HeavenStageName; from: number }[] = [
  { stage: '씨앗', from: 0 },
  { stage: '새싹', from: 100 },
  { stage: '열매', from: 500 },
  { stage: '면류관', from: 1500 },
];

/** 하늘 상급 단계와 다음 단계까지의 진행률(0..1). 최종 단계는 next가 null. */
export function heavenStage(lifetime: number): HeavenStage {
  let index = 0;
  for (let i = 0; i < HEAVEN_STAGES.length; i++) {
    if (lifetime >= HEAVEN_STAGES[i].from) index = i;
  }

  const current = HEAVEN_STAGES[index];
  const following = HEAVEN_STAGES[index + 1];
  if (!following) {
    return { stage: current.stage, next: null, progress: 1 };
  }

  const span = following.from - current.from;
  const progress = Math.min(1, Math.max(0, (lifetime - current.from) / span));
  return { stage: current.stage, next: following.from, progress };
}

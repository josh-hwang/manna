/**
 * 화평홀 · 기쁨홀 QT 나눔 모임 (소정 작업, 사용자 요청 '사람들 좀 추가해주고 QT나눔하고 있는 모습으로').
 * 의자 두 줄을 한 모임으로: 앞줄은 뒤돌아 앉고 뒷줄은 그대로 앉아 서로 마주 본다, 무릎 위에 펼친 QT 책.
 * 순수 데이터 (three 없음).
 */
import { CHAIR_ROW_X, chairSeats } from '../../../hwapyeong/layout'
import { seats as joySeats } from '../../../joy/layout'
import { CHAIR_COL_DZ, CHAIR_ROWS_X, GATHER_Z } from '../../../lobby2f/layout'
import { SOFAS } from '../../../foyer/layout'
import { ONYU_TABLES } from '../halls/layout'

/** QT 하는 모습: 책 읽기 · 이야기하기 · 들어 주기 (사용자 요청: 다 똑같지 않게) */
export type QtMood = 'read' | 'talk' | 'listen'
export interface QtSitter { x: number; z: number; ry: number; seed: string; mood?: QtMood }
/** 마주 앉은 두 줄 사이 흰 책상 (가운데 x, z 범위) */
export interface QtTable { x: number; z0: number; z1: number }

/**
 * rows: 무대에서 가까운 순서의 줄 x · seatsOf: 의자 자리 · stageRy: 무대를 볼 때 ry · pairs: 모임을 만들 줄 쌍(앞줄 번호) · windows: 모임 z 범위
 */
function groups(name: string, rows: number[], all: [number, number][], stageRy: number, pairs: number[], windows: [number, number][]): QtSitter[] {
  const out: QtSitter[] = []
  for (const r of pairs)
    for (const [z0, z1] of windows) {
      const front = rows[r], back = rows[r + 1]
      for (const [x, z] of all) {
        if (z < z0 || z > z1) continue
        if (Math.abs(x - front) < 0.01) out.push({ x, z, ry: stageRy + Math.PI, seed: `${name}-qt-${r}-${x}-${z}` }) // 뒤돌아 앉음
        else if (Math.abs(x - back) < 0.01) out.push({ x, z, ry: stageRy, seed: `${name}-qt-${r}-${x}-${z}` })
      }
    }
  return out
}

/** 화평홀: 무대가 서쪽 → 무대를 보면 ry -π/2 */
const HP_PAIRS = [0, 3, 6]
const HP_WINDOWS: [number, number][] = [[-8.9, -6.4], [-3.9, -1.4], [1.4, 3.9], [6.4, 8.9]] // 모임 하나에 마주 앉은 4명씩 (긴 책상)
const HP_ALL = groups('hp', CHAIR_ROW_X, chairSeats(), -Math.PI / 2, HP_PAIRS, HP_WINDOWS)
/** 모임마다 한 명이 이야기하고, 몇 명은 QT 책을 읽고, 나머지는 들어 준다 — 모임 안 자리 순서로 고정 */
export const HWAPYEONG_QT: QtSitter[] = HP_ALL.map((s, i): QtSitter => {
  const k = i % 8
  return { ...s, mood: k === 0 || k === 5 ? 'talk' : k === 2 || k === 6 || k === 7 ? 'read' : 'listen' }
})
/** 화평홀 QT 모임마다 마주 앉은 두 줄 사이 흰 책상 (사용자 요청) — 그 모임 의자 z 범위보다 조금 길게 */
export const HWAPYEONG_QT_TABLES: QtTable[] = HP_PAIRS.flatMap((r) => HP_WINDOWS.map(([z0, z1]): QtTable => {
  const zs = HWAPYEONG_QT.filter((s) => s.z >= z0 && s.z <= z1 && (Math.abs(s.x - CHAIR_ROW_X[r]) < 0.01 || Math.abs(s.x - CHAIR_ROW_X[r + 1]) < 0.01)).map((s) => s.z)
  return { x: (CHAIR_ROW_X[r] + CHAIR_ROW_X[r + 1]) / 2, z0: Math.min(...zs) - 0.3, z1: Math.max(...zs) + 0.3 }
}))
/** 책상 폭 (의자 한 개 폭쯤) · 걸을 수 없는 자리 */
export const QT_TABLE_D = 0.47 // 사용자 요청: 책상 폭 1.3배 (0.36 → 0.47)
export const HWAPYEONG_QT_TABLE_BOXES = HWAPYEONG_QT_TABLES.map((t) => ({ x0: t.x - QT_TABLE_D / 2, x1: t.x + QT_TABLE_D / 2, z0: t.z0, z1: t.z1 }))
/** 기쁨홀: 무대가 동쪽 → ry +π/2 (줄은 무대에서 가까운 쪽부터) */
// 사용자 요청: 기쁨홀에 앉은 사람은 모두 무대(동)를 본다 — 뒤돌아 앉지 않는다
// 사용자 요청: 기쁨홀에 앉은 사람 자리는 랜덤으로 — 전체 의자 중 무작위(고정 씨앗이라 들어올 때마다 같은 자리) 28 자리, 바로 옆자리는 피해 듬성듬성
export const JOY_QT_COUNT = 28
export const JOY_QT: QtSitter[] = (() => {
  let a = 0x6a09e667 // mulberry32 고정 씨앗
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const all = joySeats()
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  const out: QtSitter[] = []
  for (const [x, z] of all) {
    if (out.length >= JOY_QT_COUNT) break
    if (out.some((s) => Math.abs(s.x - x) < 0.01 && Math.abs(s.z - z) < 0.7)) continue // 같은 줄 바로 옆자리는 비워 둔다
    out.push({ x, z, ry: Math.PI / 2, seed: `joy-rand-${x}-${z}` })
  }
  return out
})()

/** 2층 로비 모임 의자(TV 를 본다, ry π/2)에 앉아 있는 사람들 (사용자 요청) — 띄엄띄엄 */
export const LOBBY2F_SITTERS: QtSitter[] = GATHER_Z.flatMap((gz) => CHAIR_ROWS_X.flatMap((x, r) => CHAIR_COL_DZ.map((dz, c): QtSitter | null =>
  // 사용자 요청: 다닥다닥 붙지 않게 — 줄마다 네 자리에 한 명, 앞뒤 줄은 엇갈리게
  (c + r * 2 + (gz > 0 ? 1 : 0)) % 4 === 0 ? { x, z: gz + dz, ry: Math.PI / 2, seed: `l2f-${gz}-${r}-${c}` } : null)))
  .filter((s): s is QtSitter => !!s)

/** 화평홀·기쁨홀 로비 복도 1인 소파에 앉은 사람들 (사용자 요청) — 셋 중 둘쯤, 소파가 보는 쪽을 본다 */
export const FOYER_SOFA_SITTERS: QtSitter[] = SOFAS.filter((_, i) => (i * 7 + 2) % 3 !== 0)
  .map((s, i) => ({ x: s.x, z: s.z, ry: s.facing, seed: `foyer-sofa-${i}` }))

/**
 * 온유홀 QT 나눔 (사용자 요청: '화평홀처럼 사람들이 앉아서 큐티하거나 대화하는 사람들') — 의자는 탁자 남쪽(z+0.65)에서 북쪽을 본다.
 * 두 줄씩 짝: 앞줄 사람은 뒤돌아(의자도 같이) 뒷줄 탁자를 사이에 두고 뒷줄 사람과 마주 본다 → 탁자 하나에 넷이 한 모임.
 * 모임마다 한 명이 이야기하고 나머지는 듣거나 QT 책을 읽는다. 맨 뒷줄엔 혼자 읽는 사람 둘.
 */
const ONYU_ROWS = [...new Set(ONYU_TABLES.map(([, z]) => z))].sort((a, b) => a - b)
const ONYU_SEAT_DX = [-0.45, 0.45]
const ONYU_PAIRS: { front: number; cols: number[] }[] = [
  { front: 0, cols: [-6.6, -2.2, 2.2] },
  { front: 2, cols: [-2.2, 2.2, 6.6] },
]
export const ONYU_QT: QtSitter[] = [
  ...ONYU_PAIRS.flatMap(({ front, cols }) => cols.flatMap((cx, g) => {
    const zf = ONYU_ROWS[front] + 0.65, zb = ONYU_ROWS[front + 1] + 0.65
    const moods: QtMood[] = [(['talk', 'listen', 'read'] as QtMood[])[g % 3], 'listen', g % 2 ? 'talk' : 'read', 'listen']
    // 앞줄 둘(뒤돌아 남쪽을 본다, ry 0) · 뒷줄 둘(북쪽을 본다, ry π)
    return [
      ...ONYU_SEAT_DX.map((dx, k): QtSitter => ({ x: cx + dx, z: zf, ry: 0, seed: `onyu-qt-${front}-${cx}-f${k}`, mood: moods[k] })),
      ...ONYU_SEAT_DX.map((dx, k): QtSitter => ({ x: cx + dx, z: zb, ry: Math.PI, seed: `onyu-qt-${front}-${cx}-b${k}`, mood: moods[2 + k] })),
    ]
  })),
  ...ONYU_SEAT_DX.map((dx, k): QtSitter => ({ x: -6.6 + dx, z: ONYU_ROWS[4] + 0.65, ry: Math.PI, seed: `onyu-qt-solo-${k}`, mood: 'read' })),
]
/** 뒤돌아 앉은 자리 (온유홀 build 가 그 의자를 돌린다) */
export const isOnyuTurned = (x: number, z: number) => ONYU_QT.some((s) => s.ry === 0 && Math.abs(s.x - x) < 0.01 && Math.abs(s.z - z) < 0.01)

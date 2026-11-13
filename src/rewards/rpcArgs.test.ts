/**
 * 클라이언트의 모든 applyRpc(...) 호출 인자가 마이그레이션의 SQL 함수 시그니처와 맞는지 고정한다.
 * 새 applyRpc 호출이 생기면 아래 CALLS 표에 추가해야 이 테스트가 통과한다.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const SQL = readFileSync(join(ROOT, 'supabase/migrations/20261113000000_init.sql'), 'utf8')

/** create function public.name(p_a text, p_b int) → { name: ['p_a','p_b'] } */
function sqlSignatures(sql: string): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const m of sql.matchAll(/create function public\.(\w+)\(([^)]*)\)/g)) {
    out[m[1]] = m[2].trim() ? m[2].split(',').map((p) => p.trim().split(/\s+/)[0]) : []
  }
  return out
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return sourceFiles(p)
    return /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) ? [p] : []
  })
}

/** 소스에 있는 applyRpc 호출 원문(공백 정규화) → 호출 가능한 RPC 이름들 + 넘기는 인자 키 */
const CALLS: Record<string, { names: string[]; keys: string[] }> = {
  "applyRpc('enter_service', { p_video_id: videoId })": { names: ['enter_service'], keys: ['p_video_id'] },
  "applyRpc('claim_attendance', { p_video_id: videoId })": { names: ['claim_attendance'], keys: ['p_video_id'] },
  "applyRpc('complete_prayer')": { names: ['complete_prayer'], keys: [] },
  'applyRpc(rpc, { p_outfit_id: id })': { names: ['buy_outfit', 'equip_outfit'], keys: ['p_outfit_id'] },
}

describe('applyRpc 인자 ↔ SQL 시그니처', () => {
  const sigs = sqlSignatures(SQL)
  const found = sourceFiles(join(ROOT, 'src'))
    .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/applyRpc\((?!name)[^)]*\)/g)].map((m) => m[0].replace(/\s+/g, ' ')))
    .filter((c) => !c.startsWith('applyRpc(name'))

  it('마이그레이션에서 RPC 5개를 읽는다', () => {
    expect(sigs).toMatchObject({
      enter_service: ['p_video_id'],
      claim_attendance: ['p_video_id'],
      complete_prayer: [],
      buy_outfit: ['p_outfit_id'],
      equip_outfit: ['p_outfit_id'],
    })
  })

  it('소스의 모든 applyRpc 호출이 표에 있다', () => {
    expect(found.length).toBeGreaterThan(0)
    for (const c of found) expect(Object.keys(CALLS), c).toContain(c)
  })

  it.each(Object.entries(CALLS))('%s 의 인자가 SQL 매개변수와 같다', (_, { names, keys }) => {
    for (const n of names) expect(sigs[n], n).toEqual(keys)
  })
})

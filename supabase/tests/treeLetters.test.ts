import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { asUser, createDb, newUser } from './db'

let db: PGlite
beforeAll(async () => {
  db = await createDb()
}, 60_000)

const named = async (nick: string) => {
  const uid = await newUser(db)
  await db.query('update public.profiles set nickname = $1 where id = $2', [nick, uid])
  return uid
}
type Letter = { id: number; user_id: string; nickname: string; body: string; color: number }
const hang = (uid: string, body: string | null, color: number | null = 0) =>
  asUser(db, uid, async () => (await db.query<Letter>('select * from public.hang_tree_letter($1, $2)', [body, color])).rows[0])
const list = (uid: string) => asUser(db, uid, async () => (await db.query<Letter>('select * from public.tree_letters order by id')).rows)

describe('크리스마스트리 편지', () => {
  it('편지를 걸면 내 닉네임으로 저장되고, 앞뒤 공백은 지운다', async () => {
    const uid = await named('하늘')
    const l = await hang(uid, '  메리 크리스마스!  ', 2)
    expect(l).toMatchObject({ user_id: uid, nickname: '하늘', body: '메리 크리스마스!', color: 2 })
  })

  it('다른 사람 편지도 모두 읽을 수 있다', async () => {
    const a = await named('가나')
    const b = await named('다라')
    await hang(a, 'a의 편지')
    const seen = await list(b)
    expect(seen.some((l) => l.body === 'a의 편지' && l.nickname === '가나')).toBe(true)
  })

  it.each([[''], ['   '], [null], ['가'.repeat(201)]])('빈 편지·너무 긴 편지 %j 는 거절', async (body) => {
    const uid = await named('마바')
    await expect(hang(uid, body)).rejects.toThrow('empty_letter')
  })

  it('색 번호는 0..4', async () => {
    const uid = await named('사아')
    await expect(hang(uid, '안녕', 5)).rejects.toThrow('bad_color')
  })

  it('하루 5통까지', async () => {
    const uid = await named('자차')
    for (let i = 0; i < 5; i++) await hang(uid, `편지 ${i}`)
    await expect(hang(uid, '여섯 번째')).rejects.toThrow('letter_limit')
  })

  it('테이블에 직접 쓰거나 남의 이름으로 쓸 수 없다', async () => {
    const uid = await named('카타')
    await expect(
      asUser(db, uid, () => db.query("insert into public.tree_letters (user_id, nickname, body) values ($1, '가짜', 'x')", [uid])),
    ).rejects.toThrow()
    await expect(asUser(db, uid, () => db.query('delete from public.tree_letters'))).rejects.toThrow()
  })
})

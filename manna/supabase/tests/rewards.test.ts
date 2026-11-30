import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { asUser, createDb, newUser, profile, rpc } from './db'

let db: PGlite
let uid: string

beforeAll(async () => {
  db = await createDb()
}, 60_000)

beforeEach(async () => {
  uid = await newUser(db)
})

const service = (videoId: string, starts: string, ends: string) =>
  db.query(
    `insert into public.services (video_id, title, starts_at, ends_at)
     values ($1, '주일 예배', now() + $2::interval, now() + $3::interval)
     on conflict (video_id) do update set starts_at = excluded.starts_at, ends_at = excluded.ends_at`,
    [videoId, starts, ends],
  )
const liveService = (videoId: string) => service(videoId, '-1 hour', '1 hour')

const setTalents = (n: number) =>
  db.query('update public.profiles set talents = $1 where id = $2', [n, uid])

describe('new user trigger', () => {
  it('creates a zeroed profile that owns and wears basic', async () => {
    const p = await profile(db, uid)
    expect(p).toMatchObject({
      nickname: null,
      talents: 0,
      lifetime_talents: 0,
      attendance_count: 0,
      prayer_count: 0,
      equipped_outfit: 'basic',
    })
    const owned = await db.query('select outfit_id from public.owned_outfits where user_id = $1', [uid])
    expect(owned.rows).toEqual([{ outfit_id: 'basic' }])
  })
})

describe('seed outfits', () => {
  it('has the five outfits with exact prices', async () => {
    const res = await db.query<{ id: string; price: number }>(
      'select id, price from public.outfits order by price',
    )
    expect(res.rows).toEqual([
      { id: 'basic', price: 0 },
      { id: 'white_robe', price: 30 },
      { id: 'choir_gown', price: 80 },
      { id: 'shepherd', price: 150 },
      { id: 'golden_robe', price: 500 },
    ])
  })
})

describe('attendance', () => {
  beforeEach(async () => {
    await liveService('vid1')
  })

  it('enter_service on an unknown video id is not_live', async () => {
    await expect(asUser(db, uid, () => rpc(db, 'enter_service', 'unknown_vid'))).rejects.toThrow(
      'not_live',
    )
  })

  it('enter_service on an ended or not-yet-started service is not_live', async () => {
    await service('ended', '-3 hours', '-1 hour')
    await service('future', '1 hour', '3 hours')
    for (const id of ['ended', 'future']) {
      await expect(asUser(db, uid, () => rpc(db, 'enter_service', id)), id).rejects.toThrow(
        'not_live',
      )
    }
    const sessions = await db.query('select 1 from public.attendance_sessions where user_id = $1', [uid])
    expect(sessions.rows).toHaveLength(0)
  })

  it('enter on a live service, backdate 11 min, claim pays 10', async () => {
    await liveService('live2')
    await asUser(db, uid, () => rpc(db, 'enter_service', 'live2'))
    await db.query(
      `update public.attendance_sessions set entered_at = now() - interval '11 minutes'
       where user_id = $1 and video_id = 'live2'`,
      [uid],
    )
    const p = await asUser(db, uid, () => rpc(db, 'claim_attendance', 'live2'))
    expect(p.talents).toBe(10)
  })

  it('rejects a claim right after entering', async () => {
    await asUser(db, uid, () => rpc(db, 'enter_service', 'vid1'))
    await expect(asUser(db, uid, () => rpc(db, 'claim_attendance', 'vid1'))).rejects.toThrow(
      'not_eligible',
    )
    expect((await profile(db, uid)).talents).toBe(0)
  })

  it('rejects a claim with no session', async () => {
    await expect(asUser(db, uid, () => rpc(db, 'claim_attendance', 'nope'))).rejects.toThrow(
      'not_eligible',
    )
  })

  it('pays 10 once after 10 minutes; second claim is already_claimed', async () => {
    await asUser(db, uid, () => rpc(db, 'enter_service', 'vid1'))
    await db.query(
      `update public.attendance_sessions set entered_at = now() - interval '11 minutes'
       where user_id = $1 and video_id = 'vid1'`,
      [uid],
    )
    const p = await asUser(db, uid, () => rpc(db, 'claim_attendance', 'vid1'))
    expect(p).toMatchObject({ talents: 10, lifetime_talents: 10, attendance_count: 1 })

    // Sequential double-claim (PGlite is single-connection; see report re: for update).
    await expect(asUser(db, uid, () => rpc(db, 'claim_attendance', 'vid1'))).rejects.toThrow(
      'already_claimed',
    )
    expect(await profile(db, uid)).toMatchObject({ talents: 10, attendance_count: 1 })
  })

  it('re-entering does not reset entered_at', async () => {
    await asUser(db, uid, () => rpc(db, 'enter_service', 'vid1'))
    await db.query(
      `update public.attendance_sessions set entered_at = now() - interval '11 minutes'
       where user_id = $1`,
      [uid],
    )
    await asUser(db, uid, () => rpc(db, 'enter_service', 'vid1'))
    const p = await asUser(db, uid, () => rpc(db, 'claim_attendance', 'vid1'))
    expect(p.talents).toBe(10)
  })
})

describe('prayer', () => {
  it('pays 2 three times a day, then daily_limit', async () => {
    let p
    for (let i = 0; i < 3; i++) p = await asUser(db, uid, () => rpc(db, 'complete_prayer'))
    expect(p).toMatchObject({ talents: 6, lifetime_talents: 6, prayer_count: 3 })
    await expect(asUser(db, uid, () => rpc(db, 'complete_prayer'))).rejects.toThrow('daily_limit')
    expect((await profile(db, uid)).talents).toBe(6)
  })

  it('counts prayers by Asia/Seoul calendar day', async () => {
    // One prayer 1s before today's Seoul midnight (yesterday), two 1s after (today).
    await db.query(
      `with m as (
         select (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul') as midnight
       )
       insert into public.prayers (user_id, prayed_at)
       select $1::uuid, midnight - interval '1 second' from m
       union all select $1::uuid, midnight + interval '1 second' from m
       union all select $1::uuid, midnight + interval '1 second' from m`,
      [uid],
    )
    const p = await asUser(db, uid, () => rpc(db, 'complete_prayer'))
    expect(p.talents).toBe(2)
    await expect(asUser(db, uid, () => rpc(db, 'complete_prayer'))).rejects.toThrow('daily_limit')
  })
})

describe('shop', () => {
  it('insufficient with 10 talents for white_robe', async () => {
    await setTalents(10)
    await expect(asUser(db, uid, () => rpc(db, 'buy_outfit', 'white_robe'))).rejects.toThrow(
      'insufficient',
    )
    expect((await profile(db, uid)).talents).toBe(10)
  })

  it('buys with 40 talents, lifetime unchanged, rebuy is already_owned', async () => {
    await setTalents(40)
    await db.query('update public.profiles set lifetime_talents = 40 where id = $1', [uid])
    const p = await asUser(db, uid, () => rpc(db, 'buy_outfit', 'white_robe'))
    expect(p).toMatchObject({ talents: 10, lifetime_talents: 40 })
    await expect(asUser(db, uid, () => rpc(db, 'buy_outfit', 'white_robe'))).rejects.toThrow(
      'already_owned',
    )
    expect((await profile(db, uid)).talents).toBe(10)
  })

  it('equipping an unowned outfit is not_owned', async () => {
    await expect(asUser(db, uid, () => rpc(db, 'equip_outfit', 'golden_robe'))).rejects.toThrow(
      'not_owned',
    )
    expect((await profile(db, uid)).equipped_outfit).toBe('basic')
  })

  it('equips owned outfits, including basic', async () => {
    await setTalents(30)
    await asUser(db, uid, () => rpc(db, 'buy_outfit', 'white_robe'))
    let p = await asUser(db, uid, () => rpc(db, 'equip_outfit', 'white_robe'))
    expect(p.equipped_outfit).toBe('white_robe')
    p = await asUser(db, uid, () => rpc(db, 'equip_outfit', 'basic'))
    expect(p.equipped_outfit).toBe('basic')
  })
})

describe('row level security / grants', () => {
  it('a user cannot set their own talents directly', async () => {
    // Column-level grant: only nickname is updatable, so this is denied outright.
    await expect(
      asUser(db, uid, () => db.query('update public.profiles set talents = 999 where id = $1', [uid])),
    ).rejects.toThrow(/permission denied/)
    expect((await profile(db, uid)).talents).toBe(0)
  })

  it('a user can update their own nickname but not someone else’s', async () => {
    const other = await newUser(db)
    const affected = await asUser(db, uid, async () => {
      const own = await db.query("update public.profiles set nickname = '만나' where id = $1", [uid])
      const theirs = await db.query("update public.profiles set nickname = '해커' where id = $1", [other])
      return [own.affectedRows, theirs.affectedRows]
    })
    expect(affected).toEqual([1, 0])
    expect((await profile(db, uid)).nickname).toBe('만나')
    expect((await profile(db, other)).nickname).toBeNull()
  })

  it('nickname must be 2~12 characters', async () => {
    const setNick = (n: string) =>
      asUser(db, uid, () => db.query('update public.profiles set nickname = $1 where id = $2', [n, uid]))
    await expect(setNick('a')).rejects.toThrow(/check constraint|violates/)
    await expect(setNick('가'.repeat(13))).rejects.toThrow(/check constraint|violates/)
    await setNick('가나')
    expect((await profile(db, uid)).nickname).toBe('가나')
    await setNick('가'.repeat(12))
    expect((await profile(db, uid)).nickname).toBe('가'.repeat(12))
  })

  it('profiles select is own-row only; public_profiles exposes 3 columns of everyone', async () => {
    const other = await newUser(db)
    const [own, pub] = await asUser(db, uid, async () => [
      await db.query('select id from public.profiles'),
      await db.query<Record<string, unknown>>(
        'select * from public.public_profiles where id = $1',
        [other],
      ),
    ])
    expect(own.rows).toEqual([{ id: uid }])
    expect(Object.keys(pub.rows[0]).sort()).toEqual(['equipped_outfit', 'id', 'nickname'])
  })

  it('users cannot write reward tables directly', async () => {
    const attempts = [
      "insert into public.attendance_sessions (user_id, video_id, entered_at) values (auth.uid(), 'x', now() - interval '1 hour')",
      'insert into public.prayers (user_id, prayed_at) values (auth.uid(), now())',
      "insert into public.owned_outfits (user_id, outfit_id) values (auth.uid(), 'golden_robe')",
      "update public.outfits set price = 0",
      "insert into public.sermons (title, preacher, youtube_id, preached_on) values ('t','p','y','2026-11-13')",
      "insert into public.services (video_id, title, starts_at, ends_at) values ('hack', 't', now() - interval '1 hour', now() + interval '1 hour')",
    ]
    for (const sql of attempts) {
      await expect(asUser(db, uid, () => db.query(sql)), sql).rejects.toThrow(/permission denied/)
    }
  })

  it('everyone can read outfits and sermons', async () => {
    const outfits = await asUser(db, uid, () => db.query('select id from public.outfits'))
    expect(outfits.rows).toHaveLength(5)
    await db.exec('set role anon;')
    try {
      expect((await db.query('select id from public.outfits')).rows).toHaveLength(5)
      await db.query('select id from public.sermons')
    } finally {
      await db.exec('reset role;')
    }
  })

  it('anon cannot call reward RPCs', async () => {
    await db.exec('set role anon;')
    try {
      await expect(rpc(db, 'complete_prayer')).rejects.toThrow(/permission denied/)
    } finally {
      await db.exec('reset role;')
    }
  })
})

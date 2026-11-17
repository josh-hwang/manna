import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { asUser, createDb, newUser, profile, rpc } from './db'

let db: PGlite

beforeAll(async () => {
  db = await createDb()
}, 60_000)

/** Runs a set-returning RPC as the user and returns all rows. */
const rows = <T>(uid: string, sql: string, args: unknown[] = []) =>
  asUser(db, uid, async () => (await db.query<T>(sql, args)).rows)

const makeMentor = (uid: string) => db.query('insert into public.mentors (user_id) values ($1)', [uid])

type Opened = { session_id: string; code: string }
type Joined = { session_id: string; table_no: number }
const open = async (uid: string, table: number) =>
  (await rows<Opened>(uid, 'select * from public.open_mentoring($1)', [table]))[0]
const join = (uid: string, code: string) => rows<Joined>(uid, 'select * from public.join_mentoring($1)', [code])
const redeem = async (uid: string, code: string) =>
  (await rows<{ ok: boolean }>(uid, 'select public.redeem_mentor_code($1) as ok', [code]))[0].ok
const isMember = async (uid: string, topic: string) =>
  (await rows<{ ok: boolean }>(uid, 'select public.is_mentoring_member($1) as ok', [topic]))[0].ok
const leave = (uid: string) => rows(uid, 'select public.leave_mentoring()')
const heartbeat = async (uid: string) =>
  (await rows<{ ok: boolean }>(uid, 'select public.mentoring_heartbeat() as ok'))[0].ok
type NoteRow = { mentor_id: string | null; mentee_id: string | null; lesson: string | null; next_meeting: string | null; prayer: string | null }
const getNote = async (uid: string) => (await rows<NoteRow>(uid, 'select * from public.get_mentoring_note()'))[0]

describe('complete_qt', () => {
  let uid: string
  beforeEach(async () => {
    uid = await newUser(db)
  })

  it('new profiles start with qt_count 0', async () => {
    expect((await profile(db, uid)).qt_count).toBe(0)
  })

  it.each([[''], ['   '], ['\n\t '], ['가'.repeat(201)]])('rejects note %j with empty_note', async (note) => {
    await expect(asUser(db, uid, () => rpc(db, 'complete_qt', note))).rejects.toThrow('empty_note')
    expect((await profile(db, uid)).qt_count).toBe(0)
  })

  it('rejects a null note with empty_note', async () => {
    await expect(asUser(db, uid, () => rpc(db, 'complete_qt', null))).rejects.toThrow('empty_note')
  })

  it('accepts 200 chars after trimming', async () => {
    const p = await asUser(db, uid, () => rpc(db, 'complete_qt', `  ${'가'.repeat(200)}  `))
    expect(p.qt_count).toBe(1)
    const log = await db.query<{ note: string }>('select note from public.qt_logs where user_id = $1', [uid])
    expect(log.rows[0].note).toBe('가'.repeat(200))
  })

  it('pays +2/+2 and qt_count 1 once a day; second is already_done', async () => {
    const p = await asUser(db, uid, () => rpc(db, 'complete_qt', '하나님은 사랑이시라'))
    expect(p).toMatchObject({ talents: 2, lifetime_talents: 2, qt_count: 1 })
    await expect(asUser(db, uid, () => rpc(db, 'complete_qt', '또 한 줄'))).rejects.toThrow('already_done')
    expect(await profile(db, uid)).toMatchObject({ talents: 2, lifetime_talents: 2, qt_count: 1 })
  })

  it('stores the log on the Asia/Seoul date', async () => {
    await asUser(db, uid, () => rpc(db, 'complete_qt', '말씀'))
    const res = await db.query<{ same: boolean }>(
      `select day = (now() at time zone 'Asia/Seoul')::date as same from public.qt_logs where user_id = $1`,
      [uid],
    )
    expect(res.rows).toEqual([{ same: true }])
  })

  it('allows again once the previous log is on yesterday (day boundary)', async () => {
    await asUser(db, uid, () => rpc(db, 'complete_qt', '어제'))
    await db.query('update public.qt_logs set day = day - 1 where user_id = $1', [uid])
    const p = await asUser(db, uid, () => rpc(db, 'complete_qt', '오늘'))
    expect(p).toMatchObject({ talents: 4, lifetime_talents: 4, qt_count: 2 })
  })

  it('qt_logs are readable only by their owner and not writable directly', async () => {
    await asUser(db, uid, () => rpc(db, 'complete_qt', '나만 보는 묵상'))
    const other = await newUser(db)
    expect(await rows(other, 'select * from public.qt_logs')).toHaveLength(0)
    expect(await rows(uid, 'select * from public.qt_logs')).toHaveLength(1)
    await expect(
      rows(uid, `insert into public.qt_logs (user_id, day, note) values ($1, '2000-01-01', 'x')`, [uid]),
    ).rejects.toThrow()
  })

  it('anon cannot call complete_qt', async () => {
    await db.exec('set role anon')
    try {
      await expect(db.query(`select * from public.complete_qt('x')`)).rejects.toThrow(/permission denied/)
    } finally {
      await db.exec('reset role')
    }
  })
})

describe('qt_passages', () => {
  it('signed-in users can read, but not write', async () => {
    await db.query(
      `insert into public.qt_passages (day, book, chapter, verse_from, verse_to) values ('2026-11-17', '요한복음', 3, 1, 15)`,
    )
    const uid = await newUser(db)
    expect(await rows(uid, 'select book from public.qt_passages')).toEqual([{ book: '요한복음' }])
    await expect(
      rows(uid, `insert into public.qt_passages (day, book, chapter, verse_from, verse_to) values ('2026-11-18', '창세기', 1, 1, 3)`),
    ).rejects.toThrow()
  })

  it('rejects verse_from > verse_to', async () => {
    await expect(
      db.query(`insert into public.qt_passages (day, book, chapter, verse_from, verse_to) values ('2026-11-19', '창세기', 1, 5, 3)`),
    ).rejects.toThrow()
  })
})

describe('redeem_mentor_code', () => {
  let uid: string
  beforeEach(async () => {
    uid = await newUser(db)
  })
  const invite = (code: string) => db.query('insert into public.mentor_invites (code) values ($1)', [code])

  it('valid code → mentor, code used; same code for another user is invalid', async () => {
    await invite('GOODCODE')
    expect(await redeem(uid, 'GOODCODE')).toBe(true)
    expect(await rows(uid, 'select user_id from public.mentors')).toEqual([{ user_id: uid }])
    const used = await db.query<{ used_by: string }>(`select used_by from public.mentor_invites where code = 'GOODCODE'`)
    expect(used.rows[0].used_by).toBe(uid)

    const other = await newUser(db)
    expect(await redeem(other, 'GOODCODE')).toBe(false)
    const attempts = await db.query('select 1 from public.code_attempts where user_id = $1', [other])
    expect(attempts.rows).toHaveLength(1)
  })

  it('5 wrong codes in 10 minutes → even the right code is too_many_attempts', async () => {
    await invite('LOCKED01')
    for (let i = 0; i < 5; i++) expect(await redeem(uid, `WRONG${i}`)).toBe(false)
    await expect(redeem(uid, 'LOCKED01')).rejects.toThrow('too_many_attempts')
    expect(await rows(uid, 'select user_id from public.mentors')).toHaveLength(0)
  })

  it('failures older than 10 minutes do not count', async () => {
    await invite('LATER001')
    for (let i = 0; i < 5; i++) await redeem(uid, `WRONG${i}`)
    await db.query(`update public.code_attempts set at = now() - interval '11 minutes' where user_id = $1`, [uid])
    expect(await redeem(uid, 'LATER001')).toBe(true)
  })

  it('codes are compared case-insensitively and trimmed', async () => {
    await invite('CASE0001')
    expect(await redeem(uid, '  case0001 ')).toBe(true)
  })

  it('code_attempts older than a day are cleaned up on the next attempt', async () => {
    await db.query(`insert into public.code_attempts (user_id, kind, at) values ($1, 'invite', now() - interval '2 days')`, [uid])
    await redeem(uid, 'NOSUCH01')
    const left = await db.query(`select 1 from public.code_attempts where at < now() - interval '1 day'`)
    expect(left.rows).toHaveLength(0)
  })

  it('clients cannot read invites, attempts or other mentors', async () => {
    await invite('SECRET01')
    const m = await newUser(db)
    await makeMentor(m)
    await expect(rows(uid, 'select * from public.mentor_invites')).rejects.toThrow(/permission denied/)
    await expect(rows(uid, 'select * from public.code_attempts')).rejects.toThrow(/permission denied/)
    await expect(rows(uid, 'select * from public.mentoring_sessions')).rejects.toThrow(/permission denied/)
    expect(await rows(uid, 'select * from public.mentors')).toHaveLength(0)
    await expect(rows(uid, 'insert into public.mentors (user_id) values ($1)', [uid])).rejects.toThrow()
  })
})

describe('mentoring sessions', () => {
  let mentor: string
  let mentor2: string
  let mentee: string
  let third: string
  beforeEach(async () => {
    await db.exec('delete from public.mentoring_sessions; delete from public.code_attempts;')
    ;[mentor, mentor2, mentee, third] = await Promise.all([newUser(db), newUser(db), newUser(db), newUser(db)])
    await makeMentor(mentor)
    await makeMentor(mentor2)
  })

  it('non-mentor cannot open: not_mentor', async () => {
    await expect(open(mentee, 1)).rejects.toThrow('not_mentor')
  })

  it('mentor opens a table with a 4-digit code; reopening the same table keeps it', async () => {
    const a = await open(mentor, 1)
    expect(a.code).toMatch(/^\d{4}$/)
    const b = await open(mentor, 1)
    expect(b).toEqual(a)
  })

  it('a mentor with a live session at another table gets already_open', async () => {
    await open(mentor, 1)
    await expect(open(mentor, 2)).rejects.toThrow('already_open')
  })

  it('another mentor at a live table gets table_busy; after 3 min idle it opens', async () => {
    const a = await open(mentor, 1)
    await expect(open(mentor2, 1)).rejects.toThrow('table_busy')
    await db.query(`update public.mentoring_sessions set heartbeat_at = now() - interval '3 minutes'`)
    const b = await open(mentor2, 1)
    expect(b.session_id).not.toBe(a.session_id)
    expect(b.code).toMatch(/^\d{4}$/)
    // the expired session is gone
    expect((await db.query('select 1 from public.mentoring_sessions where mentor_id = $1', [mentor])).rows).toHaveLength(0)
  })

  it('heartbeat keeps the session alive', async () => {
    await open(mentor, 1)
    await db.query(`update public.mentoring_sessions set heartbeat_at = now() - interval '90 seconds'`)
    await rows(mentor, 'select public.mentoring_heartbeat()')
    await db.query(`update public.mentoring_sessions set heartbeat_at = heartbeat_at - interval '90 seconds'`)
    await expect(open(mentor2, 1)).rejects.toThrow('table_busy')
  })

  it('heartbeat does not revive an expired session', async () => {
    const a = await open(mentor, 1)
    await db.query(`update public.mentoring_sessions set heartbeat_at = now() - interval '3 minutes'`)
    expect(await heartbeat(mentor)).toBe(false)
    expect(await join(mentee, a.code)).toEqual([])
  })

  it('heartbeat returns true only while the caller has a live session (both roles)', async () => {
    expect(await heartbeat(mentor)).toBe(false)
    const a = await open(mentor, 1)
    expect(await heartbeat(mentor)).toBe(true)
    expect(await heartbeat(mentee)).toBe(false)
    await join(mentee, a.code)
    expect(await heartbeat(mentee)).toBe(true)
    expect(await heartbeat(third)).toBe(false)
    await leave(mentor)
    expect(await heartbeat(mentee)).toBe(false)
    expect(await heartbeat(mentor)).toBe(false)
  })

  it("a mentee's heartbeat does not keep the mentor's session alive", async () => {
    const a = await open(mentor, 1)
    await join(mentee, a.code)
    await db.query(`update public.mentoring_sessions set heartbeat_at = now() - interval '3 minutes'`)
    expect(await heartbeat(mentee)).toBe(false)
    expect(await isMember(mentor, `mentoring:${a.session_id}`)).toBe(false)
  })

  it('join trims the table code', async () => {
    const a = await open(mentor, 1)
    expect(await join(mentee, ` ${a.code} `)).toEqual([{ session_id: a.session_id, table_no: 1 }])
  })

  it('codes of live sessions are distinct', async () => {
    const a = await open(mentor, 1)
    const b = await open(mentor2, 2)
    expect(a.code).not.toBe(b.code)
  })

  it('rejects tables other than 1 and 2', async () => {
    await expect(open(mentor, 3)).rejects.toThrow('invalid_table')
  })

  it('join: wrong code → no row and a failure recorded; right code → table_no', async () => {
    const a = await open(mentor, 2)
    const wrong = a.code === '0000' ? '0001' : '0000'
    expect(await join(mentee, wrong)).toEqual([])
    expect((await db.query('select 1 from public.code_attempts where user_id = $1', [mentee])).rows).toHaveLength(1)
    expect(await join(mentee, a.code)).toEqual([{ session_id: a.session_id, table_no: 2 }])
    // rejoining (e.g. after a disconnect) is fine
    expect(await join(mentee, a.code)).toEqual([{ session_id: a.session_id, table_no: 2 }])
  })

  it('join: third person table_full; mentor own_table', async () => {
    const a = await open(mentor, 1)
    await join(mentee, a.code)
    await expect(join(third, a.code)).rejects.toThrow('table_full')
    await expect(join(mentor, a.code)).rejects.toThrow('own_table')
  })

  it('join: expired session code is invalid', async () => {
    const a = await open(mentor, 1)
    await db.query(`update public.mentoring_sessions set heartbeat_at = now() - interval '3 minutes'`)
    expect(await join(mentee, a.code)).toEqual([])
  })

  it('join: 5 wrong codes (shared with redeem) → too_many_attempts', async () => {
    const a = await open(mentor, 1)
    for (let i = 0; i < 3; i++) await redeem(mentee, `NOPE${i}`)
    for (let i = 0; i < 2; i++) await join(mentee, 'abcd')
    await expect(join(mentee, a.code)).rejects.toThrow('too_many_attempts')
  })

  it('global cap: 30 failed table codes from 6 users → a 7th user is too_many_attempts until 10 min pass', async () => {
    const a = await open(mentor, 1)
    const wrong = a.code === '0000' ? '0001' : '0000'
    const users = await Promise.all(Array.from({ length: 6 }, () => newUser(db)))
    for (const u of users) for (let i = 0; i < 5; i++) expect(await join(u, wrong)).toEqual([])
    const seventh = await newUser(db)
    await expect(join(seventh, a.code)).rejects.toThrow('too_many_attempts')
    await db.query(`update public.code_attempts set at = now() - interval '11 minutes'`)
    expect(await join(seventh, a.code)).toEqual([{ session_id: a.session_id, table_no: 1 }])
  })

  it('global cap ignores mentor invite code failures', async () => {
    const a = await open(mentor, 1)
    const users = await Promise.all(Array.from({ length: 6 }, () => newUser(db)))
    for (const u of users) for (let i = 0; i < 5; i++) expect(await redeem(u, `NOPE${i}`)).toBe(false)
    const kinds = await db.query<{ kind: string }>('select distinct kind from public.code_attempts')
    expect(kinds.rows).toEqual([{ kind: 'invite' }])
    expect(await join(mentee, a.code)).toHaveLength(1)
  })

  it('a mentor with a live table cannot join another as mentee: own_table', async () => {
    await open(mentor, 1)
    const b = await open(mentor2, 2)
    await expect(join(mentor, b.code)).rejects.toThrow('own_table')
    expect((await db.query('select mentee_id from public.mentoring_sessions where id = $1', [b.session_id])).rows).toEqual([
      { mentee_id: null },
    ])
  })

  it('a seated mentee cannot open a table: already_open; after leaving they can', async () => {
    const a = await open(mentor, 1)
    await join(mentor2, a.code)
    await expect(open(mentor2, 2)).rejects.toThrow('already_open')
    await leave(mentor2)
    expect((await open(mentor2, 2)).code).toMatch(/^\d{4}$/)
  })

  it('leave: mentee leaving frees the seat; mentor leaving ends the session', async () => {
    const a = await open(mentor, 1)
    await join(mentee, a.code)
    await leave(mentee)
    expect(await join(third, a.code)).toHaveLength(1)
    await leave(mentor)
    expect((await db.query('select 1 from public.mentoring_sessions')).rows).toHaveLength(0)
  })

  it('is_mentoring_member: members true, third party false, false after leave', async () => {
    const a = await open(mentor, 1)
    await join(mentee, a.code)
    const topic = `mentoring:${a.session_id}`
    expect(await isMember(mentor, topic)).toBe(true)
    expect(await isMember(mentee, topic)).toBe(true)
    expect(await isMember(third, topic)).toBe(false)
    expect(await isMember(mentee, `mentoring:00000000-0000-0000-0000-000000000000`)).toBe(false)
    await leave(mentee)
    expect(await isMember(mentee, topic)).toBe(false)
    await leave(mentor)
    expect(await isMember(mentor, topic)).toBe(false)
  })

  describe('realtime.messages RLS', () => {
    const send = (uid: string, topic: string, extension = 'broadcast') =>
      asUser(db, uid, async () => {
        await db.query(`select set_config('realtime.topic', $1, false)`, [topic])
        try {
          await db.query(`insert into realtime.messages (topic, extension, payload) values ($1, $2, '{}')`, [
            topic,
            extension,
          ])
          return (await db.query('select 1 from realtime.messages where topic = $1', [topic])).rows.length
        } finally {
          await db.exec('reset realtime.topic')
        }
      })

    it('members may send/read on their channel; others are refused', async () => {
      const a = await open(mentor, 1)
      await join(mentee, a.code)
      const topic = `mentoring:${a.session_id}`
      await expect(send(third, topic)).rejects.toThrow(/row-level security/)
      expect(await send(mentee, topic)).toBe(1)
      expect(await send(mentor, topic)).toBe(2)
      await expect(send(mentee, topic, 'presence')).rejects.toThrow(/row-level security/)
      // third party cannot even read existing messages
      const seen = await asUser(db, third, async () => {
        await db.query(`select set_config('realtime.topic', $1, false)`, [topic])
        try {
          return (await db.query('select 1 from realtime.messages')).rows.length
        } finally {
          await db.exec('reset realtime.topic')
        }
      })
      expect(seen).toBe(0)
    })

    it('RLS is enabled on realtime.messages', async () => {
      const r = await db.query<{ on: boolean }>(`select relrowsecurity as on from pg_class where oid = 'realtime.messages'::regclass`)
      expect(r.rows[0].on).toBe(true)
    })
  })

  describe('mentoring notes', () => {
    const save = (uid: string, lesson: string | null, next: string | null = '', prayer: string | null = '') =>
      asUser(db, uid, async () =>
        (await db.query<Record<string, string>>('select * from public.save_mentoring_note($1, $2, $3)', [lesson, next, prayer])).rows[0],
      )

    it('no live session with a mentee → no_session', async () => {
      await expect(save(mentee, '1과')).rejects.toThrow('no_session')
      await open(mentor, 1)
      await expect(save(mentor, '1과')).rejects.toThrow('no_session')
    })

    it('either member saves; both read; third party reads nothing; pair continues next time', async () => {
      const a = await open(mentor, 1)
      await join(mentee, a.code)
      const n = await save(mentor, '1과 구원', '목요일 8시', '가족 건강')
      expect(n).toMatchObject({ mentor_id: mentor, mentee_id: mentee, lesson: '1과 구원', next_meeting: '목요일 8시', prayer: '가족 건강' })
      await save(mentee, '2과 믿음', '금요일', '시험')
      expect(await rows(mentor, 'select lesson from public.mentoring_notes')).toEqual([{ lesson: '2과 믿음' }])
      expect(await rows(mentee, 'select lesson from public.mentoring_notes')).toEqual([{ lesson: '2과 믿음' }])
      expect(await rows(third, 'select * from public.mentoring_notes')).toHaveLength(0)
      await expect(
        rows(mentee, `update public.mentoring_notes set lesson = 'x'`),
      ).rejects.toThrow()

      await leave(mentor)
      const b = await open(mentor, 2)
      await join(mentee, b.code)
      expect(await rows(mentee, 'select lesson from public.mentoring_notes')).toEqual([{ lesson: '2과 믿음' }])
    })

    it('a null field keeps the saved value (no overwriting the other person)', async () => {
      const a = await open(mentor, 1)
      await join(mentee, a.code)
      await save(mentor, '3과 성령', null, null)
      const n = await save(mentee, null, null, '취업')
      expect(n).toMatchObject({ lesson: '3과 성령', next_meeting: '', prayer: '취업' })
      expect(await getNote(mentor)).toMatchObject({ lesson: '3과 성령', next_meeting: '', prayer: '취업' })
    })

    it('get_mentoring_note: both members get their pair note; third party and lone mentor get nothing', async () => {
      const a = await open(mentor, 1)
      expect((await getNote(mentor)).mentor_id).toBeNull()
      await join(mentee, a.code)
      expect((await getNote(mentee)).mentor_id).toBeNull() // no note saved yet
      await save(mentor, '1과', '수요일', '가족')
      const want = { mentor_id: mentor, mentee_id: mentee, lesson: '1과', next_meeting: '수요일', prayer: '가족' }
      expect(await getNote(mentor)).toMatchObject(want)
      expect(await getNote(mentee)).toMatchObject(want)
      expect((await getNote(third)).mentor_id).toBeNull()
      // another pair's note is never returned
      const b = await open(mentor2, 2)
      await join(third, b.code)
      expect((await getNote(third)).mentor_id).toBeNull()
      expect((await getNote(mentor2)).mentor_id).toBeNull()
      await leave(mentee)
      expect((await getNote(mentee)).mentor_id).toBeNull()
    })

    it('rejects a field over 500 chars', async () => {
      const a = await open(mentor, 1)
      await join(mentee, a.code)
      await expect(save(mentor, '가'.repeat(501))).rejects.toThrow()
      await expect(save(mentor, '', '', '가'.repeat(501))).rejects.toThrow()
      expect((await save(mentor, '가'.repeat(500))).lesson).toHaveLength(500)
    })
  })
})

describe('grants', () => {
  it('anon can execute none of the new functions', async () => {
    const res = await db.query<{ name: string }>(
      `select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in (
         'complete_qt','redeem_mentor_code','open_mentoring','join_mentoring','mentoring_heartbeat',
         'leave_mentoring','is_mentoring_member','save_mentoring_note','get_mentoring_note')
         and has_function_privilege('anon', p.oid, 'execute')`,
    )
    expect(res.rows).toEqual([])
    const all = await db.query<{ n: number }>(
      `select count(*)::int as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in (
         'complete_qt','redeem_mentor_code','open_mentoring','join_mentoring','mentoring_heartbeat',
         'leave_mentoring','is_mentoring_member','save_mentoring_note','get_mentoring_note')
         and has_function_privilege('authenticated', p.oid, 'execute')`,
    )
    expect(all.rows[0].n).toBe(9)
  })

  it('internal helper check_code_attempts is executable by neither anon nor authenticated', async () => {
    const res = await db.query<{ anon: boolean; auth: boolean }>(
      `select has_function_privilege('anon', 'public.check_code_attempts(uuid)', 'execute') as anon,
              has_function_privilege('authenticated', 'public.check_code_attempts(uuid)', 'execute') as auth`,
    )
    expect(res.rows).toEqual([{ anon: false, auth: false }])
    const uid = await newUser(db)
    await expect(rows(uid, 'select public.check_code_attempts($1)', [uid])).rejects.toThrow(/permission denied/)
  })
})

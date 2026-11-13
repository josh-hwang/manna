import { PGlite } from '@electric-sql/pglite'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const MIGRATION = fileURLToPath(
  new URL('../migrations/20261113000000_init.sql', import.meta.url),
)

// Minimal stand-in for what Supabase provides before user migrations run.
// Not part of the migration: real Supabase already has these.
const SUPABASE_STUB = `
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create role anon nologin;
  create role authenticated nologin;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  -- Supabase's default privileges: API roles get everything in public;
  -- RLS and explicit revokes in the migration are what lock things down.
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`

export async function createDb(): Promise<PGlite> {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  await db.exec(readFileSync(MIGRATION, 'utf8'))
  return db
}

/** Inserts an auth user (as superuser); the migration's trigger creates the profile. */
export async function newUser(db: PGlite): Promise<string> {
  const id = randomUUID()
  await db.query('insert into auth.users (id) values ($1)', [id])
  return id
}

/** Runs fn as the `authenticated` role with auth.uid() = userId, then resets to superuser. */
export async function asUser<T>(db: PGlite, userId: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role authenticated; set request.jwt.claim.sub = '${userId}';`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub;')
  }
}

export interface Profile {
  id: string
  nickname: string | null
  talents: number
  lifetime_talents: number
  attendance_count: number
  prayer_count: number
  equipped_outfit: string
}

/** Calls an RPC that returns the updated profiles row. */
export async function rpc(db: PGlite, fn: string, ...args: unknown[]): Promise<Profile> {
  const params = args.map((_, i) => `$${i + 1}`).join(', ')
  const res = await db.query<Profile>(`select * from public.${fn}(${params})`, args)
  return res.rows[0]
}

/** Reads a profile as superuser (bypasses RLS). */
export async function profile(db: PGlite, userId: string): Promise<Profile> {
  const res = await db.query<Profile>('select * from public.profiles where id = $1', [userId])
  return res.rows[0]
}

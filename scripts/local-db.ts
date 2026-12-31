// Pangkalan data tempatan (PGlite) untuk mod demo dan ujian. Menjalankan schema.sql yang sama seperti Supabase.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

export const DEMO_TEACHER = '00000000-0000-4000-8000-000000000001'
const read = (f: string) => readFileSync(new URL(`../supabase/${f}`, import.meta.url), 'utf8')

export async function openDb(dir?: string) {
  const db = await PGlite.create(dir)
  const { rows } = await db.query<{ ok: boolean }>(`select to_regclass('public.teachers') is not null as ok`)
  if (!rows[0].ok) {
    await db.exec(`
      create role anon nologin; create role authenticated nologin;
      create schema auth;
      create table auth.users (id uuid primary key, email text);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth, public to anon, authenticated;
      insert into auth.users values ('${DEMO_TEACHER}', 'guru@demo.test');`)
    await db.exec(read('schema.sql'))
    await db.exec(read('seed.sql'))
    await db.exec(`select public.add_teacher('guru@demo.test')`)
  }
  return db
}

// Panggil fungsi seperti PostgREST: peranan anon atau authenticated, tidak pernah superuser.
export async function callRpc(db: PGlite, fn: string, args: Record<string, unknown>, user?: string, ip = 'local') {
  if (!/^[gt]_[a-z_]+$/.test(fn)) throw new Error('Fungsi tidak sah')
  const names = Object.keys(args)
  if (names.some((n) => !/^p_[a-z_]+$/.test(n))) throw new Error('Parameter tidak sah')
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.headers', $2, true)`, [user ?? '', JSON.stringify({ 'x-forwarded-for': ip })])
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
    const res = await tx.query<{ data: unknown }>(`select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as data`, names.map((n) => args[n]))
    return res.rows[0]?.data ?? null
  })
}

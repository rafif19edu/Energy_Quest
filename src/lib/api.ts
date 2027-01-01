import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
// Supabase menamakan kunci ini VITE_SUPABASE_PUBLISHABLE_KEY dalam panduannya, jadi kedua-dua nama diterima.
const key = (import.meta.env.VITE_SUPABASE_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined
export const MODE: 'supabase' | 'demo' | 'unset' = url && key ? 'supabase' : import.meta.env.DEV ? 'demo' : 'unset'
const sb: SupabaseClient | null = MODE === 'supabase' ? createClient(url!, key!) : null

export class ApiError extends Error {
  network: boolean
  constructor(message: string, network = false) {
    super(message)
    this.network = network
  }
}
const OFFLINE = 'Tiada sambungan internet. Semak WiFi dan cuba lagi.'

async function call<T>(fn: string, args: object, teacher: boolean): Promise<T> {
  if (sb) {
    const { data, error, status } = await sb.rpc(fn, args).abortSignal(AbortSignal.timeout(15000))
    if (!error) return data as T
    if (!status || status >= 500) throw new ApiError(OFFLINE, true)
    throw new ApiError(error.message)
  }
  let res: Response
  try {
    res = await fetch(`/api/rpc/${fn}`, {
      method: 'POST', body: JSON.stringify(args), signal: AbortSignal.timeout(15000),
      headers: { 'content-type': 'application/json', ...(teacher ? { 'x-demo-guru': '1' } : {}) },
    })
  } catch {
    throw new ApiError(OFFLINE, true)
  }
  if (res.status >= 500) throw new ApiError(OFFLINE, true)
  const data = await res.json()
  if (!res.ok) throw new ApiError(data.message)
  return data as T
}

// --- Guru -------------------------------------------------------------------
export const guru = <T,>(fn: string, args: object = {}) => call<T>(`t_${fn}`, args, true)

export async function teacherReady(): Promise<'in' | 'out' | 'denied'> {
  if (!sb) return localStorage.getItem('eq_demo_guru') ? 'in' : 'out'
  const { data } = await sb.auth.getSession()
  if (!data.session) return 'out'
  return (await guru<boolean>('me')) ? 'in' : 'denied'
}
export async function teacherLogin(email: string, password: string) {
  if (!sb) return void localStorage.setItem('eq_demo_guru', '1')
  const { error } = await sb.auth.signInWithPassword({ email, password })
  if (error) throw new ApiError(error.status === 400 ? 'Email atau password tidak betul.' : error.message)
}
export async function teacherLogout() {
  localStorage.removeItem('eq_demo_guru')
  await sb?.auth.signOut()
}

// Panggil cb apabila data sesi berubah. Pulangkan fungsi untuk berhenti.
export function watchSession(id: string, cb: () => void) {
  let last = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const fire = () => {
    clearTimeout(timer)
    timer = setTimeout(() => { last = Date.now(); cb() }, Math.max(150, 2000 - (Date.now() - last)))
  }
  if (!sb) {
    const t = setInterval(cb, 2000)
    return () => clearInterval(t)
  }
  let live = false
  let tick = 0
  const filter = `session_id=eq.${id}`
  const ch = sb.channel(`live-${id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'attempts', filter }, fire)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'session_groups', filter }, fire)
    .subscribe((s) => { live = s === 'SUBSCRIBED'; if (live) fire() })
  // Tanpa realtime: setiap 5 saat. Dengan realtime: setiap 15 saat, untuk status tidak aktif dan reset.
  const poll = setInterval(() => { if (!live || ++tick % 3 === 0) fire() }, 5000)
  return () => { clearInterval(poll); clearTimeout(timer); void sb.removeChannel(ch) }
}

// --- Kumpulan ---------------------------------------------------------------
const TOKEN = 'eq_token'
export const getToken = () => localStorage.getItem(TOKEN)
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN, t) : localStorage.removeItem(TOKEN))

export async function murid<T>(fn: string, args: object = {}): Promise<T> {
  try {
    return await call<T>(`g_${fn}`, { p_token: getToken(), ...args }, false)
  } catch (e) {
    if (e instanceof ApiError && e.message.includes('TOKEN_TIDAK_SAH')) {
      setToken(null)
      window.dispatchEvent(new Event('eq-logout'))
      throw new ApiError('Kumpulan ini telah masuk pada telefon lain. Masukkan kod semula untuk guna telefon ini.')
    }
    throw e
  }
}
export async function groupLogin(code: string) {
  const r = await call<{ ok: boolean; message?: string; token: string }>('g_login', { p_code: code }, false)
  if (!r.ok) throw new ApiError(r.message!)
  setToken(r.token)
}

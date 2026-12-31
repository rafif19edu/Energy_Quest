// Jawapan disimpan pada telefon supaya tidak hilang apabila browser ditutup atau internet terputus.
import { ApiError, getToken, murid } from './api.ts'
import type { Answers, Result } from './types.ts'

type Queued = { attempt: string; group: string; answers: Answers; duration: number }
const read = <T,>(k: string, d: T): T => {
  try { return JSON.parse(localStorage.getItem(k) ?? '') as T } catch { return d }
}
const write = (k: string, v: unknown) => {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storan penuh: teruskan tanpa simpanan */ }
}

export const saveDraft = (attempt: string, state: unknown) => write(`eq_draf_${attempt}`, state)
export const loadDraft = <T,>(attempt: string, d: T) => read<T>(`eq_draf_${attempt}`, d)
const clearDraft = (attempt: string) => localStorage.removeItem(`eq_draf_${attempt}`)

const queue = () => read<Queued[]>('eq_giliran', [])
export const isQueued = (attempt: string) => queue().some((q) => q.attempt === attempt)

export async function submit(attempt: string, group: string, answers: Answers, duration: number): Promise<Result | null> {
  try {
    const r = await murid<Result>('submit', { p_attempt: attempt, p_answers: answers })
    clearDraft(attempt)
    return r
  } catch (e) {
    if (e instanceof ApiError && e.network) {
      write('eq_giliran', [...queue().filter((q) => q.attempt !== attempt), { attempt, group, answers, duration }])
      return null
    }
    throw e
  }
}

let busy = false
export async function flush(group: string) {
  if (busy || !getToken()) return
  busy = true
  try {
    for (const q of queue().filter((x) => x.group === group)) {
      try {
        const r = await murid<Result>('submit', { p_attempt: q.attempt, p_answers: q.answers, p_duration: q.duration, p_queued: true })
        window.dispatchEvent(new CustomEvent('eq-terhantar', { detail: r }))
      } catch (e) {
        if (!(e instanceof ApiError) || e.network || !e.message.includes('CUBAAN_TIADA')) break
        window.dispatchEvent(new CustomEvent('eq-terhantar', { detail: null }))
      }
      write('eq_giliran', queue().filter((x) => x.attempt !== q.attempt))
      clearDraft(q.attempt)
    }
  } finally {
    busy = false
  }
}

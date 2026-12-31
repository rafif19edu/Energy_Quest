import { useCallback, useEffect, useRef, useState } from 'react'

export const fmtTime = (s: number | null | undefined) => {
  if (s == null) return '–'
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
}
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
export const fmtDate = (d: string) => new Date(d).toLocaleString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtClock = (d: string) => new Date(d).toLocaleTimeString('ms-MY', { hour: 'numeric', minute: '2-digit' })
export const uid = () => Math.random().toString(36).slice(2, 8)
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Muat data, simpan ralat, dan muat semula mengikut selang masa.
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[], every = 0) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const ref = useRef(fn)
  ref.current = fn
  const seq = useRef(0)
  const reload = useCallback(async () => {
    const n = ++seq.current
    try {
      const d = await ref.current()
      if (n === seq.current) { setData(d); setError(null) }
    } catch (e) {
      if (n === seq.current) setError((e as Error).message)
    }
  }, [])
  useEffect(() => {
    void reload()
    const t = every ? setInterval(reload, every) : undefined
    return () => { clearInterval(t); seq.current++ }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error, reload, setData }
}
export function useNow(ms = 1000) {
  const [, set] = useState(0)
  useEffect(() => { const t = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(t) }, [ms])
  return Date.now()
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { murid } from '../lib/api.ts'
import type { Result } from '../lib/types.ts'
import { fmtDate, fmtTime, useLoad } from '../lib/util.ts'
import { Btn, Loading, Notice, toast } from '../ui/kit.tsx'
import { ResultView } from './ResultView.tsx'

type Row = { id: string; started_at: string; active: boolean; score: number; max: number; rank: number; duration: number; attempts: Result[] }
export function Records() {
  const nav = useNavigate()
  const { data, error } = useLoad<Row[]>(() => murid('history'), [])
  const [open, setOpen] = useState<Result | null>(null)
  if (open) return <ResultView r={open} onNext={() => setOpen(null)} />
  return (
    <main className="mx-auto max-w-2xl px-4 py-5">
      <Btn onClick={() => nav('/arena')}>Kembali ke arena</Btn>
      <h1 className="mb-5 mt-5 text-3xl">Rekod kumpulan</h1>
      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <Loading />}
      {data?.length === 0 && <p className="text-mute">Belum ada rekod. Markah akan muncul di sini selepas checkpoint pertama selesai.</p>}
      <div className="space-y-6">
        {data?.map((s) => (
          <section key={s.id} className="panel p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg">{fmtDate(s.started_at)}</h2><p className="num text-2xl font-bold">{s.score}/{s.max}</p>
            </div>
            <p className="text-mute">{s.active ? 'Sesi sedang berjalan' : `Tempat ke-${s.rank}`}, masa {fmtTime(s.duration)}</p>
            <ul className="mt-3 divide-y divide-rail/60 border-t border-rail/60">
              {s.attempts.map((a) => (
                <li key={a.id}>
                  <button type="button" className="flex min-h-14 w-full items-center gap-3 text-left hover:text-electric" onClick={() => murid<Result>('review', { p_attempt: a.id }).then(setOpen).catch((e) => toast(e.message, true))}>
                    <span className="num w-11 font-bold">CP{a.checkpoint_no}</span><span className="flex-1">{a.title}</span><span className="num font-bold">{a.score}/{a.max}</span><span className="text-sm underline underline-offset-4">Semak</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}

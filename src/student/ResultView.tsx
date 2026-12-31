import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { play } from '../lib/sound.ts'
import type { Result, ResultItem } from '../lib/types.ts'
import { calm, fmtTime } from '../lib/util.ts'
import { Medal, Sparks } from '../ui/Celebrate.tsx'
import { Btn, Notice } from '../ui/kit.tsx'

const PART = { cari: 'Cari kesalahan', betulkan: 'Pembetulan', silap: 'Tersilap tanda' }
export function ResultRow({ r }: { r: ResultItem }) {
  return (
    <div className="flex gap-3 py-3">
      <span className={`grid size-8 shrink-0 place-items-center rounded-full font-bold text-night ${r.correct ? 'bg-neon' : 'bg-alarm'}`} aria-label={r.correct ? 'Betul' : 'Salah'}>{r.correct ? '✓' : '✕'}</span>
      <div className="min-w-0 flex-1">
        {r.part && <p className="text-sm text-mute">{PART[r.part]}</p>}
        <p>{r.label}</p>
        {!r.correct && r.part !== 'cari' && <p className="text-alarm">Jawapan anda: {r.given?.trim() || 'tiada jawapan'}</p>}
        {(r.part !== 'cari' || !r.correct) && <p className="text-neon">{r.correct ? '' : 'Jawapan betul: '}<b>{r.answer}</b></p>}
        {r.explain && <p className="mt-1 text-sm text-mute">{r.explain}</p>}
      </div>
    </div>
  )
}
// fresh: baru dihantar, jadi dedahkan satu demi satu.
export function ResultView({ r, fresh, onNext }: { r: Result; fresh?: boolean; onNext: () => void }) {
  const items = r.results ?? []
  const [shown, setShown] = useState(fresh && !calm() ? 0 : items.length)
  const all = shown >= items.length
  const [party, setParty] = useState(false)
  useEffect(() => {
    if (!fresh) return
    if (!all) {
      const t = setTimeout(() => { play(items[shown].correct ? 'correct' : 'wrong'); setShown(shown + 1) }, shown ? 480 : 350)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => { setParty(true); play('cheer') }, 450)
    return () => clearTimeout(t)
  }, [shown, all, fresh]) // eslint-disable-line react-hooks/exhaustive-deps
  const each = r.total ? r.max / r.total : 0
  const score = all ? r.score : items.slice(0, shown).filter((x) => x.correct).length * each
  return (
    <main className="mx-auto max-w-2xl overflow-x-clip px-4 pb-28 pt-6">
      <p className="text-mute">CP{r.checkpoint_no}: {r.checkpoint_title}</p>
      <h1 className="text-2xl">{r.title}</h1>
      <div className="relative my-6 flex items-center justify-between gap-4">
        <div>
          <p className="num text-7xl font-extrabold leading-none" aria-live="polite">{score}<span className="text-3xl text-mute"> / {r.max}</span></p>
          <p className="mt-2 text-mute">{r.correct} daripada {r.total} betul, masa {fmtTime(r.duration)}{r.late ? ', diterima lewat' : ''}</p>
        </div>
        <div className="relative w-28 shrink-0">{(party || !fresh) && <Medal no={r.checkpoint_no} className="w-28" />}{party && <Sparks />}</div>
      </div>
      {party && <p className="display mb-4 text-xl font-semibold text-neon">Checkpoint {r.checkpoint_no} selesai{r.rank ? `. Kumpulan anda kini di tempat ke-${r.rank}.` : '.'}</p>}
      {r.answers_hidden
        ? <Notice>Guru akan membuka jawapan betul selepas sesi tamat. Anda boleh melihatnya dalam Rekod.</Notice>
        : <div className="divide-y divide-rail/60 border-y border-rail/60">
            {items.slice(0, shown).map((x) => <motion.div key={x.id} initial={fresh ? { x: -16, opacity: 0 } : false} animate={{ x: 0, opacity: 1 }}><ResultRow r={x} /></motion.div>)}
          </div>}
      <div className="fixed inset-x-0 bottom-0 z-20 bg-night/95 p-4">
        <div className="mx-auto max-w-2xl">
          {!all ? <Btn big className="w-full" onClick={() => setShown(items.length)}>Langkau</Btn>
            : <Btn kind="go" big className="w-full" onClick={onNext}>{!fresh ? 'Kembali' : r.next_no ? `Teruskan ke CP${r.next_no}` : 'Lihat keputusan kumpulan'}</Btn>}
        </div>
      </div>
    </main>
  )
}

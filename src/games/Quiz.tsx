import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { play, setTempo, tempoFor } from '../lib/sound.ts'
import type { Answers, PubQuiz } from '../lib/types.ts'
import { Btn } from '../ui/kit.tsx'
import { Runner } from '../ui/Track.tsx'

export function Quiz({ content, state, set }: { content: PubQuiz; state: Answers; set: (a: Answers) => void }) {
  const qs = content.questions
  const [i, setI] = useState(() => Math.max(0, qs.findIndex((q) => !state[q.id])))
  const q = qs[i]
  useEffect(() => setTempo(tempoFor(`${q.scenario ?? ''} ${q.q}`)), [q])
  return (
    <div className="mx-auto max-w-2xl">
      <nav className="mb-4 flex gap-1.5" aria-label="Senarai soalan">
        {qs.map((x, n) => (
          <button key={x.id} type="button" onClick={() => setI(n)} aria-current={n === i} aria-label={`Soalan ${n + 1}${state[x.id] ? ', sudah dijawab' : ''}`}
            className={`num h-11 flex-1 rounded font-bold ${n === i ? 'bg-electric text-night' : state[x.id] ? 'bg-neon text-night' : 'bg-deck'}`}>{n + 1}</button>
        ))}
      </nav>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={q.id} initial={{ x: 28, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -28, opacity: 0 }} transition={{ duration: 0.15 }}>
          {q.scenario && (
            <div className="lane mb-4 flex items-center gap-3 px-3 py-2" style={{ borderBottom: '2px solid rgb(255 255 255 / .55)' }}>
              <Runner on color="var(--color-flare)" className="size-14 shrink-0" />
              <p className="text-lg leading-snug">{q.scenario}</p>
            </div>
          )}
          <h2 className="mb-4 text-xl">{q.q}</h2>
          <div className="grid gap-2.5" role="radiogroup" aria-label={q.q}>
            {q.options.map((o) => {
              const sel = state[q.id] === o
              return (
                <motion.button key={o} type="button" role="radio" aria-checked={sel} whileTap={{ scale: 0.97 }} onClick={() => { set({ ...state, [q.id]: o }); play('select') }}
                  className={`flex min-h-14 items-center gap-3 rounded-md border-2 px-4 py-3 text-left text-lg ${sel ? 'border-electric bg-electric font-semibold text-night' : 'border-transparent bg-deck hover:border-electric'}`}>
                  <span className={`size-5 shrink-0 rounded-full border-2 ${sel ? 'border-night bg-night' : 'border-mute'}`} />{o}
                </motion.button>
              )
            })}
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="mt-5 flex justify-between gap-2">
        <Btn disabled={i === 0} onClick={() => setI(i - 1)}>Sebelumnya</Btn>
        <Btn kind={state[q.id] ? 'main' : 'plain'} disabled={i === qs.length - 1} onClick={() => setI(i + 1)}>Soalan seterusnya</Btn>
      </div>
    </div>
  )
}

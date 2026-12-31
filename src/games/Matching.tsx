import { motion } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { play } from '../lib/sound.ts'
import type { Answers, PubMatching } from '../lib/types.ts'

export function Matching({ content, state, set }: { content: PubMatching; state: Answers; set: (a: Answers) => void }) {
  const [pick, setPick] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<{ id: string; d: string }[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const owner = (r: string) => content.lefts.find((l) => state[l.id] === r)?.id
  const no = (id?: string) => (id ? content.lefts.findIndex((l) => l.id === id) + 1 : 0)

  useLayoutEffect(() => {
    const draw = () => {
      const b = box.current!.getBoundingClientRect()
      setSize({ w: b.width, h: b.height })
      setLines(Object.entries(state).flatMap(([id, r]) => {
        const l = box.current!.querySelector(`[data-l="${id}"]`)?.getBoundingClientRect()
        const t = box.current!.querySelectorAll('[data-r]')[content.rights.indexOf(r)]?.getBoundingClientRect()
        if (!l || !t) return []
        const [x1, y1, x2, y2] = [l.right - b.left, l.top + l.height / 2 - b.top, t.left - b.left, t.top + t.height / 2 - b.top]
        return [{ id, d: `M${x1} ${y1} C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}` }]
      }))
    }
    draw()
    const o = new ResizeObserver(draw)
    o.observe(box.current!)
    return () => o.disconnect()
  }, [state, content])

  const link = (r: string) => {
    if (!pick) { const o = owner(r); if (o) { setPick(o); play('select') } return }
    const next = Object.fromEntries(Object.entries(state).filter(([, v]) => v !== r))
    set({ ...next, [pick]: r })
    play('connect')
    setPick(null)
  }
  const cls = 'flex min-h-14 w-full items-center gap-2 rounded-md border-2 p-2 text-left leading-snug transition-colors'
  const Tag = ({ n }: { n: number }) => <span className={`num grid size-6 shrink-0 place-items-center rounded-full text-sm font-bold ${n ? 'bg-neon text-night' : 'border border-rail'}`}>{n || ''}</span>
  return (
    <div>
      <p className="mb-3 text-mute" aria-live="polite">{pick ? 'Sekarang tekan pasangannya di sebelah kanan.' : 'Tekan satu item di sebelah kiri.'}</p>
      <div ref={box} className="relative mx-auto grid max-w-3xl grid-cols-2 gap-x-9 sm:gap-x-24">
        <svg className="pointer-events-none absolute inset-0" width={size.w} height={size.h} aria-hidden>
          {lines.map((l) => <motion.path key={l.id + state[l.id]} d={l.d} fill="none" stroke="#3df58a" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} />)}
        </svg>
        <div className="grid content-between gap-2.5">
          {content.lefts.map((l, i) => (
            <button key={l.id} data-l={l.id} type="button" aria-pressed={pick === l.id} onClick={() => { setPick(pick === l.id ? null : l.id); play('select') }}
              className={`${cls} ${pick === l.id ? 'border-electric bg-electric text-night' : 'border-transparent bg-deck hover:border-electric'}`}>
              <span className="num grid size-6 shrink-0 place-items-center font-bold">{i + 1}</span><span>{l.text}</span>
            </button>
          ))}
        </div>
        <div className="grid content-between gap-2.5">
          {content.rights.map((r) => (
            <button key={r} data-r type="button" onClick={() => link(r)}
              className={`${cls} ${owner(r) ? 'border-neon bg-navy' : pick ? 'border-electric bg-deck' : 'border-transparent bg-deck'}`}>
              <Tag n={no(owner(r))} /><span>{r}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

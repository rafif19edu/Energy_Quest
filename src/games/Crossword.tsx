import { useEffect, useMemo, useRef, useState } from 'react'
import { play } from '../lib/sound.ts'
import type { Answers, PubCrossword } from '../lib/types.ts'
import { cellsOf } from './logic.ts'

const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
export function Crossword({ content, state, set }: { content: PubCrossword; state: Answers; set: (a: Answers) => void }) {
  const { layout, clues } = content
  const [cur, setCur] = useState(0)
  const [pos, setPos] = useState(0)
  const entry = layout.entries[cur]
  const cells = cellsOf(entry)
  const { byCell, nums } = useMemo(() => {
    const byCell = new Map<string, number[]>(), nums = new Map<string, number>()
    layout.entries.forEach((e, i) => { cellsOf(e).forEach((k) => byCell.set(k, [...(byCell.get(k) ?? []), i])); nums.set(`${e.r},${e.c}`, e.num) })
    return { byCell, nums }
  }, [layout])
  const full = (i: number, s = state) => cellsOf(layout.entries[i]).every((k) => s[k])

  const type = (ch: string) => {
    const next = { ...state, [cells[pos]]: ch }
    set(next)
    const was = byCell.get(cells[pos])!.filter((i) => full(i)).length
    const now = byCell.get(cells[pos])!.filter((i) => full(i, next)).length
    play(now > was ? 'word' : 'key')
    if (pos < cells.length - 1) setPos(pos + 1)
  }
  const back = () => {
    play('key')
    const at = state[cells[pos]] ? pos : Math.max(0, pos - 1)
    const next = { ...state }
    delete next[cells[at]]
    set(next)
    setPos(at)
  }
  const go = (i: number) => { const n = (i + layout.entries.length) % layout.entries.length; setCur(n); const c = cellsOf(layout.entries[n]); const e = c.findIndex((k) => !state[k]); setPos(e < 0 ? 0 : e) }
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if (/^[a-z]$/i.test(e.key)) type(e.key.toUpperCase())
      else if (e.key === 'Backspace') back()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  const grid = useRef<HTMLDivElement>(null)
  // Pastikan petak aktif tidak terlindung oleh papan huruf.
  useEffect(() => { grid.current?.querySelector('[data-aktif]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [cur, pos])
  const tap = (k: string) => {
    const here = byCell.get(k)!
    const same = cells[pos] === k
    const pick = same && here.length > 1 ? here[(here.indexOf(cur) + 1) % here.length] : here.includes(cur) ? cur : here[0]
    setCur(pick)
    setPos(cellsOf(layout.entries[pick]).indexOf(k))
    play('select')
  }

  return (
    <div className="gap-6 lg:flex lg:items-start">
      <div ref={grid} className="overflow-x-auto pb-2">
        <div className="mx-auto grid w-max gap-[3px]" style={{ gridTemplateColumns: `repeat(${layout.cols}, clamp(26px, calc((100vw - 40px) / ${Math.max(layout.cols, 7)} - 3px), 38px))` }}>
          {Array.from({ length: layout.rows * layout.cols }, (_, i) => {
            const r = Math.floor(i / layout.cols), c = i % layout.cols, k = `${r},${c}`
            const own = byCell.get(k)
            if (!own) return <span key={k} className="aspect-square" />
            const active = cells[pos] === k, inWord = cells.includes(k), done = own.some((x) => full(x))
            return (
              <button key={k} type="button" data-aktif={active || undefined} onClick={() => tap(k)} aria-label={`Petak baris ${r + 1} lajur ${c + 1}${state[k] ? `, ${state[k]}` : ', kosong'}`}
                className={`num relative grid aspect-square scroll-mb-96 scroll-mt-4 place-items-center lg:scroll-mb-4 rounded-[3px] text-xl font-bold ${active ? 'bg-neon text-night' : inWord ? 'bg-electric text-night' : done ? 'bg-ink text-night' : 'bg-[#cfdcf4] text-night'}`}>
                {nums.has(k) && <span className="absolute left-0.5 top-0 text-[10px] font-semibold leading-tight">{nums.get(k)}</span>}
                {state[k] ?? ''}
              </button>
            )
          })}
        </div>
      </div>
      <div className="contents lg:block lg:flex-1">
        <div className="sticky bottom-[69px] z-10 -mx-4 bg-night px-4 py-2 lg:static lg:mx-0 lg:bg-transparent lg:p-0">
          <div className="mb-3 flex items-center gap-2 rounded-md bg-deck p-1.5">
            <button type="button" aria-label="Klu sebelumnya" className="grid size-11 shrink-0 place-items-center rounded bg-navy text-xl" onClick={() => go(cur - 1)}>‹</button>
            <p className="flex-1 text-center leading-snug" aria-live="polite"><b className="num">{entry.num} {entry.dir === 'across' ? 'melintang' : 'menurun'}</b> ({entry.len} huruf)<br />{clues[entry.id]}</p>
            <button type="button" aria-label="Klu seterusnya" className="grid size-11 shrink-0 place-items-center rounded bg-navy text-xl" onClick={() => go(cur + 1)}>›</button>
          </div>
          <div className="space-y-1.5" aria-label="Papan huruf">
            {KEYS.map((row, i) => (
              <div key={row} className="flex justify-center gap-1">
                {[...row].map((ch) => <button key={ch} type="button" onClick={() => type(ch)} className="num h-11 max-w-11 flex-1 rounded bg-rail text-lg font-semibold active:bg-electric active:text-night">{ch}</button>)}
                {i === 2 && <button type="button" onClick={back} className="h-11 rounded bg-rail px-3 font-semibold active:bg-flare active:text-night">Padam</button>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

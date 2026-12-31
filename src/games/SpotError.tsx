import { motion } from 'motion/react'
import { useState } from 'react'
import { play } from '../lib/sound.ts'
import type { Answers, PubSpot } from '../lib/types.ts'
import { Btn, Confirm, Notice } from '../ui/kit.tsx'

const SEL = '_pilihan'
export function SpotError({ content, state, set, onLock }: { content: PubSpot; state: Answers; set: (a: Answers) => void; onLock: (sel: string[]) => Promise<void> }) {
  const [ask, setAsk] = useState(false)
  const [error, setError] = useState('')
  const locked = content.locked
  const sel = locked ?? (state[SEL] ? state[SEL].split(',') : [])
  const found = Object.keys(content.corrections ?? {})
  const toggle = (id: string) => {
    if (sel.includes(id)) { play('select'); return set({ ...state, [SEL]: sel.filter((x) => x !== id).join(',') }) }
    if (sel.length >= content.count) return setError(`Anda hanya boleh memilih ${content.count} kenyataan. Buang satu pilihan dahulu.`)
    setError('')
    play('select')
    set({ ...state, [SEL]: [...sel, id].join(',') })
  }
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-xl">{locked ? 'Pilih pembetulan yang tepat' : `Cari ${content.count} kesalahan`}</h2>
        {!locked && <p className="num shrink-0 text-lg" aria-live="polite">{sel.length} / {content.count} dipilih</p>}
      </div>
      {locked && (
        <div className="mb-4">
          <Notice tone={found.length === content.count ? 'ok' : 'warn'}>
            {found.length === 0 ? 'Tiada kesalahan dijumpai. Tekan Hantar jawapan untuk meneruskan.' : `${found.length} daripada ${content.count} kesalahan dijumpai.`}
          </Notice>
        </div>
      )}
      <ul className="grid gap-3">
        {content.statements.map((s) => {
          const on = sel.includes(s.id), hit = found.includes(s.id)
          return (
            <li key={s.id} className={`relative rounded-md border-2 ${on ? 'border-flare bg-deck' : 'border-transparent bg-deck'} ${locked && !on ? 'opacity-60' : ''}`}>
              <button type="button" disabled={!!locked} aria-pressed={on} onClick={() => toggle(s.id)} className="flex min-h-16 w-full items-center gap-3 p-3.5 text-left text-lg leading-snug disabled:cursor-default">
                <svg viewBox="0 0 24 24" className={`size-8 shrink-0 transition-transform ${on ? 'scale-125 text-flare' : 'text-mute'}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></svg>
                <span className="flex-1">
                  {s.image && <img src={s.image} alt={s.image_alt ?? ''} className="mb-2 max-h-56 rounded" />}
                  {s.text}
                </span>
              </button>
              {locked && on && (
                <motion.span initial={{ scale: 2.2, opacity: 0, rotate: -3 }} animate={{ scale: 1, opacity: 1, rotate: -3 }} transition={{ duration: 0.18 }}
                  className={`display mb-3 ml-14 inline-block origin-left rounded-sm border-2 bg-night px-2 py-0.5 font-bold ${hit ? 'border-neon text-neon' : 'border-alarm text-alarm'}`}>
                  {hit ? 'Kesalahan dijumpai' : 'Kenyataan ini betul'}
                </motion.span>
              )}
              {hit && (
                <div className="grid gap-2 border-t border-rail p-3" role="radiogroup" aria-label={`Pembetulan untuk: ${s.text}`}>
                  {content.corrections![s.id].map((o) => {
                    const c = state[s.id] === o
                    return (
                      <button key={o} type="button" role="radio" aria-checked={c} onClick={() => { set({ ...state, [s.id]: o }); play('select') }}
                        className={`flex min-h-12 items-center gap-3 rounded px-3 py-2 text-left ${c ? 'bg-electric font-semibold text-night' : 'bg-navy hover:bg-rail'}`}>
                        <span className={`size-4 shrink-0 rounded-full border-2 ${c ? 'border-night bg-night' : 'border-mute'}`} />{o}
                      </button>
                    )
                  })}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {error && <div className="mt-3"><Notice tone="warn">{error}</Notice></div>}
      {!locked && <Btn kind="main" big className="mt-5 w-full" disabled={!sel.length} onClick={() => setAsk(true)}>Sahkan pilihan</Btn>}
      {ask && (
        <Confirm title="Sahkan pilihan ini?" yes="Sahkan pilihan" onClose={() => setAsk(false)}
          onYes={async () => { try { await onLock(sel); play('stamp'); setError('') } catch (e) { setError((e as Error).message) } setAsk(false) }}>
          {sel.length < content.count && <p className="mb-2 text-flare">Anda baru memilih {sel.length} daripada {content.count} kesalahan.</p>}
          <p>Pilihan kesalahan tidak boleh ditukar selepas ini. Kemudian anda akan memilih pembetulan.</p>
        </Confirm>
      )}
    </div>
  )
}

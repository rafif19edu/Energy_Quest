import { useEffect, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { onSoundChange, soundOn, toggleSound } from '../lib/sound.ts'

const KINDS = {
  go: 'bg-neon text-night hover:bg-[#7dffb4]',
  main: 'bg-electric text-night hover:bg-[#84c4ff]',
  plain: 'bg-deck text-ink hover:bg-rail',
  line: 'border border-rail text-ink hover:bg-deck',
  danger: 'border border-alarm text-alarm hover:bg-alarm hover:text-night',
}
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof KINDS; big?: boolean; busy?: boolean }
export function Btn({ kind = 'plain', big, busy, className = '', children, disabled, ...p }: BtnProps) {
  return (
    <button type="button" {...p} disabled={disabled || busy}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-semibold transition-colors disabled:opacity-50 ${KINDS[kind]} ${big ? 'min-h-14 px-6 text-lg' : ''} ${className}`}>
      {busy ? 'Sebentar…' : children}
    </button>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-mute">{hint}</span>}
    </label>
  )
}
export function Check({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
      <input type="checkbox" className="mt-1 size-5 shrink-0 accent-neon" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span><span className="font-medium">{label}</span>{hint && <span className="block text-sm text-mute">{hint}</span>}</span>
    </label>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error' | 'ok'; children: ReactNode }) {
  const c = { info: 'border-electric', warn: 'border-flare', error: 'border-alarm', ok: 'border-neon' }[tone]
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-md border-l-4 bg-deck px-4 py-3 ${c}`}>{children}</div>
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose() }}
      className={`m-auto w-[calc(100%-2rem)] rounded-lg bg-navy p-5 text-ink backdrop:bg-black/70 ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
      <h2 className="mb-3 text-xl">{title}</h2>
      {children}
    </dialog>
  )
}
export function Confirm({ title, children, yes, kind = 'go', onYes, onClose }: { title: string; children?: ReactNode; yes: string; kind?: BtnProps['kind']; onYes: () => unknown; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="text-mute">{children}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Btn onClick={onClose}>Batal</Btn>
        <Btn kind={kind} busy={busy} onClick={async () => { setBusy(true); try { await onYes() } finally { setBusy(false) } }}>{yes}</Btn>
      </div>
    </Dialog>
  )
}

// Mesej ringkas di bawah skrin.
let push: (m: { text: string; bad?: boolean }) => void = () => {}
export const toast = (text: string, bad = false) => push({ text, bad })
export function Toasts() {
  const [m, set] = useState<{ text: string; bad?: boolean } | null>(null)
  useEffect(() => { push = set; return () => { push = () => {} } }, [])
  useEffect(() => { if (!m) return; const t = setTimeout(() => set(null), m.bad ? 7000 : 3500); return () => clearTimeout(t) }, [m])
  return (
    <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
      {m && <div className={`pointer-events-auto max-w-md rounded-md px-4 py-3 font-medium text-night shadow-lg ${m.bad ? 'bg-alarm' : 'bg-neon'}`}>{m.text}</div>}
    </div>
  )
}

export function SoundBtn({ className = '' }: { className?: string }) {
  const on = useSyncExternalStore(onSoundChange, soundOn)
  return (
    <button type="button" onClick={toggleSound} aria-pressed={on} aria-label={on ? 'Matikan bunyi' : 'Hidupkan bunyi'}
      className={`grid size-11 shrink-0 place-items-center rounded-md bg-deck hover:bg-rail ${className}`}>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
        {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
    </button>
  )
}
export const Bolt = ({ className = 'size-6' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden><path d="M13.5 1.5 4.8 13.4h5.4L8.7 22.5l10-12.9h-5.8z" fill="currentColor" /></svg>
)
export const Loading = ({ text = 'Memuatkan…' }: { text?: string }) => <p className="p-8 text-center text-mute" role="status">{text}</p>
export const Sample = () => <span className="rounded-sm border border-flare px-1.5 text-sm text-flare">Contoh</span>

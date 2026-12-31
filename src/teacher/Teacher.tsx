import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { MODE, teacherLogin, teacherLogout, teacherReady } from '../lib/api.ts'
import { Bolt, Btn, Field, Loading, Notice } from '../ui/kit.tsx'
import { Checkpoints, PrintQR } from './Checkpoints.tsx'
import { Dashboard } from './Dashboard.tsx'
import { GameEditor } from './GameEditor.tsx'
import { Games } from './Games.tsx'
import { LivePage } from './Live.tsx'
import { Report } from './Report.tsx'
import { PrintCodes, Students } from './Students.tsx'

const NAV = [['', 'Dashboard'], ['live', 'Live Dashboard'], ['game', 'Game Creator'], ['checkpoint', 'Checkpoint'], ['murid', 'Murid'], ['laporan', 'Laporan']]
export default function Teacher() {
  const [st, setSt] = useState<'wait' | 'in' | 'out' | 'denied' | 'error'>('wait')
  const nav = useNavigate()
  const check = () => teacherReady().then(setSt).catch(() => setSt('error'))
  useEffect(() => { void check() }, [])
  if (st === 'wait') return <Loading />
  if (st !== 'in') return <Login state={st} onIn={check} />
  return (
    <div className="lg:flex">
      <nav aria-label="Menu guru" className="no-print bg-navy lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-56 lg:shrink-0 lg:flex-col lg:py-5">
        <Link to="/guru" className="display flex items-center gap-2 px-5 pt-4 text-xl font-extrabold lg:pb-6 lg:pt-0" style={{ fontStretch: '115%' }}><Bolt className="size-6 text-neon" />Energy Quest</Link>
        <div className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-1 lg:flex-col lg:py-0">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={`/guru/${to}`} end={!to} className={({ isActive }) => `flex min-h-11 shrink-0 items-center rounded-md px-3 font-medium ${isActive ? 'bg-electric text-night' : 'hover:bg-deck'}`}>{label}</NavLink>
          ))}
        </div>
        <button type="button" className="hidden min-h-11 px-6 text-left text-mute hover:text-ink lg:block" onClick={async () => { await teacherLogout(); nav('/') }}>Log keluar</button>
      </nav>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="live" element={<LivePage />} />
          <Route path="live/:id" element={<LivePage />} />
          <Route path="game" element={<Games />} />
          <Route path="game/:id" element={<GameEditor />} />
          <Route path="checkpoint" element={<Checkpoints />} />
          <Route path="cetak/qr" element={<PrintQR />} />
          <Route path="cetak/kod/:id" element={<PrintCodes />} />
          <Route path="murid" element={<Students />} />
          <Route path="laporan" element={<Report />} />
        </Routes>
        <button type="button" className="no-print mt-10 min-h-11 text-mute underline lg:hidden" onClick={async () => { await teacherLogout(); nav('/') }}>Log keluar</button>
      </main>
    </div>
  )
}

function Login({ state, onIn }: { state: string; onIn: () => void }) {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try { await teacherLogin(email, pw); onIn() } catch (x) { setError((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 p-6">
      <h1 className="text-4xl">Masuk sebagai guru</h1>
      {state === 'error' && <Notice tone="error">Tidak dapat menghubungi server. Semak internet dan cuba lagi.</Notice>}
      {state === 'denied' ? (
        <><Notice tone="error">Akaun ini belum didaftarkan sebagai guru. Jalankan arahan add_teacher dalam README.</Notice>
          <Btn onClick={async () => { await teacherLogout(); onIn() }}>Guna akaun lain</Btn></>
      ) : MODE === 'demo' ? (
        <><Notice>Mod demo. Data disimpan pada komputer ini sahaja.</Notice><Btn kind="go" big onClick={go as never} busy={busy}>Masuk sebagai guru demo</Btn></>
      ) : (
        <form onSubmit={go} className="space-y-4">
          <Field label="Email"><input className="field" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password"><input className="field" type="password" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Btn type="submit" kind="go" big busy={busy} className="w-full">Masuk</Btn>
        </form>
      )}
      <Link to="/" className="py-2 text-mute underline underline-offset-4">Masuk sebagai kumpulan</Link>
    </main>
  )
}

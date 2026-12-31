import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { guru } from '../lib/api.ts'
import { play } from '../lib/sound.ts'
import type { ClassData } from '../lib/types.ts'
import { fmtDate, useLoad } from '../lib/util.ts'
import { Btn, Check, Dialog, Loading, Notice } from '../ui/kit.tsx'

type ClassRow = { id: string; name: string; students: number; sessions: number; avg_pct: number | null; last_session: string | null; cp_done: number[] }
type Overview = { active: { id: string; class_id: string; class_name: string } | null; checkpoints: { no: number; title: string; game: string | null; ready: boolean }[]; classes: ClassRow[] }

export function Dashboard() {
  const { data: d, error } = useLoad<Overview>(() => guru('overview'), [], 15000)
  const [start, setStart] = useState<ClassRow | null>(null)
  if (!d) return error ? <Notice tone="error">{error}</Notice> : <Loading />
  const missing = d.checkpoints.filter((c) => !c.ready)
  return (
    <div className="max-w-6xl space-y-8">
      <h1 className="text-4xl">Dashboard</h1>
      {d.active && (
        <section className="flex flex-wrap items-center gap-4 rounded-lg border-2 border-neon bg-navy p-5">
          <div className="flex-1"><h2 className="text-2xl">Sesi {d.active.class_name} sedang berjalan</h2><p className="text-mute">Hanya satu sesi boleh berjalan pada satu masa.</p></div>
          <Link to={`/guru/live/${d.active.id}`} className="inline-flex min-h-14 items-center rounded-md bg-neon px-6 text-lg font-semibold text-night">Buka Live Dashboard</Link>
        </section>
      )}
      {missing.length > 0 && <Notice tone="warn">{missing.map((c) => `CP${c.no}`).join(', ')} belum ada game terbitan. <Link className="underline" to="/guru/checkpoint">Tetapkan game</Link> sebelum memulakan sesi.</Notice>}
      <section className="grid gap-5 xl:grid-cols-3">
        {d.classes.map((c) => (
          <article key={c.id} className="panel flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-2xl">{c.name}</h2><p className="text-mute">{c.students} murid, {c.sessions} sesi</p></div>
              <div className="text-right"><p className="num text-3xl font-bold">{c.avg_pct == null ? '–' : `${c.avg_pct}%`}</p><p className="text-sm text-mute">purata markah</p></div>
            </div>
            <div className="mt-5 flex-1">
              <p className="mb-2 text-sm text-mute">{c.last_session ? `Sesi terakhir, ${fmtDate(c.last_session)}` : 'Belum ada sesi'}</p>
              <ul className="space-y-1.5">
                {d.checkpoints.map((cp, i) => (
                  <li key={cp.no} className="flex items-center gap-3">
                    <span className="num w-9 text-sm font-semibold">CP{cp.no}</span>
                    <span className="flex flex-1 gap-1" aria-hidden>{[0, 1, 2, 3].map((n) => <span key={n} className={`h-2.5 flex-1 rounded-sm ${n < c.cp_done[i] ? 'bg-neon' : 'bg-deck'}`} />)}</span>
                    <span className="w-24 text-right text-sm text-mute">{c.cp_done[i]} / 4 siap</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Btn kind="go" className="flex-1" disabled={!!d.active || missing.length > 0 || !c.students} onClick={() => setStart(c)}>Mula sesi</Btn>
              <Link to={`/guru/murid?kelas=${c.id}`} className="inline-flex min-h-11 items-center rounded-md bg-deck px-4 font-semibold hover:bg-rail">Murid</Link>
              <Link to={`/guru/laporan?kelas=${c.id}`} className="inline-flex min-h-11 items-center rounded-md bg-deck px-4 font-semibold hover:bg-rail">Laporan</Link>
            </div>
          </article>
        ))}
      </section>
      <section className="panel p-5">
        <h2 className="mb-3 text-xl">Misi semasa</h2>
        <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {d.checkpoints.map((c) => <li key={c.no} className="flex gap-3 border-b border-rail/50 py-2"><b className="num w-10 text-electric">CP{c.no}</b><span className="flex-1">{c.title}</span><span className="text-mute">{c.game ?? 'Tiada game'}</span></li>)}
        </ul>
      </section>
      {start && <StartDialog cls={start} onClose={() => setStart(null)} />}
    </div>
  )
}

function StartDialog({ cls, onClose }: { cls: ClassRow; onClose: () => void }) {
  const nav = useNavigate()
  const { data } = useLoad<ClassData>(() => guru('class', { p_class: cls.id }), [cls.id])
  const [absent, setAbsent] = useState<string[]>([])
  const [scan, setScan] = useState(true)
  const [turn, setTurn] = useState(false)
  const [hide, setHide] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true)
    try {
      const id = await guru<string>('start_session', { p_class: cls.id, p_absent: absent, p_require_scan: scan, p_enforce_rotation: turn, p_show_answers: hide ? 'after_session' : 'after_submit' })
      play('whistle')
      nav(`/guru/live/${id}`)
    } catch (e) { setError((e as Error).message); setBusy(false) }
  }
  return (
    <Dialog title={`Mula sesi ${cls.name}`} onClose={onClose} wide>
      <div className="max-h-[62dvh] space-y-5 overflow-y-auto pr-1">
        <fieldset>
          <legend className="mb-2 font-medium">Kehadiran <span className="font-normal text-mute">(tekan nama murid yang tidak hadir)</span></legend>
          {!data ? <Loading /> : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.groups.map((g) => (
                <div key={g.id}>
                  <p className="mb-1.5 text-sm text-mute">{g.name}, mula di CP{g.start_checkpoint}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.students.filter((s) => s.group_id === g.id).map((s) => {
                      const off = absent.includes(s.id)
                      return <button key={s.id} type="button" aria-pressed={off} onClick={() => setAbsent(off ? absent.filter((x) => x !== s.id) : [...absent, s.id])} className={`min-h-9 rounded px-2.5 text-sm ${off ? 'bg-night text-mute line-through' : 'bg-deck hover:bg-rail'}`}>{s.name}{off && <span className="sr-only"> tidak hadir</span>}</button>
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </fieldset>
        <div className="border-t border-rail pt-3">
          <Check label="Wajib scan QR" hint="Kumpulan mesti berada di stesen untuk membuka misi." checked={scan} onChange={setScan} />
          <Check label="Wajib ikut giliran" hint="Kumpulan tidak boleh membuka stesen lain sebelum gilirannya." checked={turn} onChange={setTurn} />
          <Check label="Simpan jawapan sehingga sesi tamat" hint="Kumpulan nampak markah, tetapi jawapan betul dibuka selepas sesi tamat." checked={hide} onChange={setHide} />
        </div>
      </div>
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      <div className="mt-5 flex justify-end gap-2"><Btn onClick={onClose}>Batal</Btn><Btn kind="go" busy={busy} onClick={go}>Mula sesi</Btn></div>
    </Dialog>
  )
}

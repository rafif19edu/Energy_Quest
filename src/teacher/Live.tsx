import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { guru, watchSession } from '../lib/api.ts'
import { play } from '../lib/sound.ts'
import type { Live, LiveGroup } from '../lib/types.ts'
import { fmtClock, fmtTime, pct, useLoad, useNow } from '../lib/util.ts'
import { Sparks } from '../ui/Celebrate.tsx'
import { Btn, Confirm, Loading, Notice, SoundBtn, toast } from '../ui/kit.tsx'
import { Lane, LANE, LaneNo, routeOf, Runner } from '../ui/Track.tsx'

const byRank = (a: LiveGroup, b: LiveGroup) => (a.rank ?? 99) - (b.rank ?? 99) || a.no - b.no
export function LivePage() {
  const { id } = useParams()
  const { data, error } = useLoad<{ active: { id: string } | null }>(() => guru('overview'), [id], id ? 0 : 8000)
  const sid = id ?? data?.active?.id
  if (sid) return <LiveBoard key={sid} id={sid} />
  if (!data) return error ? <Notice tone="error">{error}</Notice> : <Loading />
  return <div className="max-w-xl"><h1 className="mb-3 text-4xl">Live Dashboard</h1><p className="mb-5 text-mute">Tiada sesi yang sedang berjalan. Mulakan sesi dari Dashboard, dan kemajuan kumpulan akan muncul di sini.</p><Link to="/guru" className="inline-flex min-h-11 items-center rounded-md bg-neon px-4 font-semibold text-night">Pergi ke Dashboard</Link></div>
}

function LiveBoard({ id }: { id: string }) {
  const { data: d, error, reload } = useLoad<Live>(() => guru('live', { p_session: id }), [id])
  const [end, setEnd] = useState(false)
  const [podium, setPodium] = useState(false)
  const [codes, setCodes] = useState(false)
  const [reset, setReset] = useState<{ id: string; text: string } | null>(null)
  const prev = useRef<Live | null>(null)
  const skew = useRef(0)
  const now = useNow()
  const ended = !!d?.session.ended_at
  useEffect(() => (ended ? undefined : watchSession(id, reload)), [id, ended, reload])

  useEffect(() => {
    if (!d) return
    skew.current = new Date(d.now).getTime() - Date.now()
    const p = prev.current
    prev.current = d
    if (!p) return
    const old = (g: LiveGroup) => p.groups.find((x) => x.id === g.id)
    if (d.groups.some((g) => g.help_at && !old(g)?.help_at)) play('bell')
    else if (d.groups.some((g) => g.done > (old(g)?.done ?? 0))) play('cheer')
    else if (d.groups.some((g) => g.idle && !old(g)?.idle)) play('bell')
    const lead = (x: Live) => x.groups.find((g) => g.rank === 1)?.id
    if (lead(p) && lead(p) !== lead(d)) setTimeout(() => play('rank'), 700)
  }, [d])

  if (!d) return error ? <Notice tone="error">{error}</Notice> : <Loading />
  const t = now + skew.current
  const s = d.session
  const active = d.groups.filter((g) => g.online).length
  const [sum, max] = d.groups.reduce(([a, b], g) => [a + g.score, b + g.max], [0, 0])
  const done = d.groups.reduce((n, g) => n + g.done, 0)
  const cpOf = (gid: string | null) => d.checkpoints.find((c) => c.game_id === gid)
  const answers = d.groups.flatMap((g) => g.attempts).reduce((a, x) => ({ ok: a.ok + x.correct, all: a.all + (x.submitted_at ? x.total : 0) }), { ok: 0, all: 0 })
  const hard = d.questions.filter((q) => q.correct < q.total).slice(0, 5)

  const status = (g: LiveGroup) => {
    if (!g.joined) return 'Belum masuk'
    if (g.done === 4) return 'Selesai semua'
    const cp = cpOf(g.current_game_id)
    if (!g.online) return 'Telefon terputus'
    if (cp) return `Main CP${cp.no}, ${g.answered}/${cp.items} dijawab`
    return `Menuju CP${g.next_no}`
  }
  const alerts = [
    ...d.groups.filter((g) => g.help_at).map((g) => ({ key: `h${g.id}`, at: g.help_at!, tone: 'help', text: `${g.name} minta bantuan`, g })),
    ...d.groups.filter((g) => g.idle).map((g) => ({ key: `i${g.id}`, at: d.now, tone: 'idle', text: `${g.name} tiada aktiviti lebih 3 minit`, g })),
    ...d.groups.flatMap((g) => g.attempts.filter((a) => a.submitted_at).map((a) => ({ key: a.id, at: a.submitted_at!, tone: 'done', text: `${g.name} siap CP${cpOf(a.game_id)?.no}, ${a.score}/${a.max}`, g }))),
  ].sort((a, b) => (a.tone === 'done' ? 1 : 0) - (b.tone === 'done' ? 1 : 0) || +new Date(b.at) - +new Date(a.at))

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="text-4xl">{s.class_name}</h1>
          <p className="text-mute">{ended ? 'Sesi telah tamat' : 'Sesi berjalan'}, <span className="num">{fmtTime((ended ? +new Date(s.ended_at!) : t) / 1000 - +new Date(s.started_at) / 1000)}</span></p></div>
        <SoundBtn />
        <Btn onClick={() => setCodes(!codes)} aria-expanded={codes}>{codes ? 'Sembunyi kod' : 'Papar kod'}</Btn>
        <Btn className="hidden sm:inline-flex" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}>Skrin penuh</Btn>
        {ended ? <><Btn onClick={() => { setPodium(true); play('victory') }}>Papar podium</Btn><Link to="/guru/laporan" className="inline-flex min-h-11 items-center rounded-md bg-electric px-4 font-semibold text-night">Buka laporan</Link></> : <Btn kind="danger" onClick={() => setEnd(true)}>Tamat sesi</Btn>}
      </header>
      {error && <Notice tone="warn">{error} Paparan ini mungkin lewat.</Notice>}
      {codes && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{d.groups.map((g) => <div key={g.id} className="panel flex items-center gap-3 p-3"><LaneNo no={g.no} /><div><p className="text-sm text-mute">{g.name}</p><p className="num text-3xl font-extrabold tracking-wider">{g.code}</p></div></div>)}</div>}

      <dl className="grid grid-cols-2 gap-y-4 border-y border-rail py-4 lg:grid-cols-4">
        {[['Murid hadir', `${d.present}`, `daripada ${d.students}`], ['Kumpulan aktif', `${active}`, 'daripada 4'], ['Purata markah', max ? `${pct(sum, max)}%` : '–', `${answers.ok} betul, ${answers.all - answers.ok} salah`], ['Misi selesai', `${pct(done, 16)}%`, `${done} daripada 16`]].map(([k, v, x]) => (
          <div key={k} className="border-l-2 border-rail pl-4 first:border-0 lg:first:pl-0"><dt className="text-mute">{k}</dt><dd><span className="num text-4xl font-bold">{v}</span> <span className="text-mute">{x}</span></dd></div>
        ))}
      </dl>

      <section aria-label="Trek kemajuan">
        {d.groups.map((g) => {
          const cp = cpOf(g.current_game_id)
          const part = cp ? Math.min(0.9, g.answered / cp.items) : 0
          return (
            <Lane key={g.id} no={g.no} tall progress={Math.min(1, (g.done + part) / 4)} running={g.online && g.done < 4 && !ended} done={g.done}
              gates={doneFirst(g, d)} className={g.help_at ? 'call-help' : ''}
              right={<div className="flex w-36 shrink-0 flex-col justify-center border-l-2 border-white/50 bg-navy px-3 sm:w-60"><p className="truncate font-semibold">{g.name}</p>
                <p className={`truncate text-sm ${g.help_at || g.idle ? 'font-semibold text-flare' : 'text-mute'}`}>{g.help_at ? 'Minta bantuan' : g.idle ? 'Tiada aktiviti' : status(g)}</p></div>} />
          )
        })}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <section className="panel p-5">
          <h2 className="mb-3 text-xl">Ranking</h2>
          <ol className="space-y-2">
            {[...d.groups].sort(byRank).map((g) => (
              <motion.li layout key={g.id} transition={{ type: 'spring', stiffness: 260, damping: 28 }} className={`flex items-center gap-4 rounded-md px-3 py-2.5 ${g.rank === 1 ? 'bg-rail' : 'bg-deck'}`}>
                <span className="num w-8 text-center text-3xl font-extrabold">{g.rank ?? '–'}</span><LaneNo no={g.no} />
                <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold">{g.name}</span><span className="text-sm text-mute">{g.members} ahli hadir, masa {g.done ? fmtTime(g.duration) : '–'}</span></span>
                <span className="text-right"><motion.span key={g.score} initial={{ scale: 1.35 }} animate={{ scale: 1 }} className="num inline-block text-3xl font-extrabold">{g.score}</motion.span><span className="block text-sm text-mute">{g.max ? `${pct(g.score, g.max)}%` : 'belum ada markah'}</span></span>
              </motion.li>
            ))}
          </ol>
        </section>
        <section className="panel p-5">
          <h2 className="mb-3 text-xl">Makluman</h2>
          {!alerts.length && <p className="text-mute">Belum ada makluman. Checkpoint yang selesai dan permintaan bantuan akan muncul di sini.</p>}
          <ul className="max-h-80 space-y-1 overflow-y-auto" aria-live="polite">
            {alerts.map((a) => (
              <li key={a.key} className="flex min-h-11 items-center gap-3">
                <span aria-hidden className={`num grid size-7 shrink-0 place-items-center rounded-full font-bold text-night ${a.tone === 'done' ? 'bg-neon' : 'bg-flare'}`}>{a.tone === 'done' ? '✓' : '!'}</span>
                <span className="flex-1">{a.text}</span>
                {a.tone === 'help' ? <Btn kind="main" onClick={() => guru('resolve_help', { p_session: id, p_group: a.g.id }).then(reload).catch((e) => toast(e.message, true))}>Selesai</Btn> : a.tone === 'done' && <span className="text-sm text-mute">{fmtClock(a.at)}</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel p-5">
        <h2 className="mb-3 text-xl">Checkpoint</h2>
        <div className="overflow-x-auto">
          <table className="data min-w-[760px]">
            <thead><tr><th>Kumpulan</th>{d.checkpoints.map((c) => <th key={c.id}><span className="num font-bold text-ink">CP{c.no}</span> {c.title}</th>)}</tr></thead>
            <tbody>
              {d.groups.map((g) => (
                <tr key={g.id}>
                  <td><span className="flex items-center gap-2"><LaneNo no={g.no} className="size-7 text-base" />{g.name}</span></td>
                  {d.checkpoints.map((c) => {
                    const a = g.attempts.find((x) => x.game_id === c.game_id)
                    return (
                      <td key={c.id}>
                        {!a ? <span className="text-mute">Belum mula</span> : a.submitted_at
                          ? <div className="flex items-center gap-2"><span><b className="num text-lg">{a.score}/{a.max}</b><span className="block text-sm text-mute">{fmtTime(a.duration)}{a.late ? ', lewat' : ''}</span></span>
                              {!ended && <button type="button" className="min-h-9 rounded px-2 text-sm text-mute underline underline-offset-4 hover:text-ink" onClick={() => setReset({ id: a.id, text: `CP${c.no} untuk ${g.name} (${a.score}/${a.max})` })}>Reset</button>}</div>
                          : <span className="text-flare">Sedang main<span className="num block text-sm">{fmtTime(Math.max(0, (t - +new Date(a.started_at)) / 1000))}</span></span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel p-5">
        <h2 className="mb-3 text-xl">Soalan yang sukar</h2>
        {!hard.length ? <p className="text-mute">{answers.all ? 'Semua jawapan setakat ini betul.' : 'Senarai ini muncul selepas checkpoint pertama dihantar.'}</p> : (
          <ul className="divide-y divide-rail/50">{hard.map((q) => <li key={q.no + q.label + q.part} className="flex gap-4 py-2.5"><b className="num w-10 shrink-0 text-electric">CP{q.no}</b><span className="flex-1">{q.label}{q.part && <span className="text-mute"> ({q.part === 'cari' ? 'mencari kesalahan' : 'pembetulan'})</span>}</span><span className="shrink-0 text-mute">{q.total - q.correct} daripada {q.total} salah</span></li>)}</ul>
        )}
      </section>

      {end && <Confirm title="Tamatkan sesi ini?" yes="Tamat sesi" kind="danger" onClose={() => setEnd(false)} onYes={async () => { try { await guru('end_session', { p_session: id }); await reload(); setPodium(true); play('victory') } catch (e) { toast((e as Error).message, true) } setEnd(false) }}>
        {done < 16 && <p className="mb-2 font-medium text-flare">{16 - done} checkpoint belum selesai.</p>}<p>Kumpulan tidak boleh memulakan game selepas ini. Sesi yang tamat tidak boleh dibuka semula.</p></Confirm>}
      {reset && <Confirm title="Reset game ini?" yes="Reset game" kind="danger" onClose={() => setReset(null)} onYes={async () => { try { await guru('reset_attempt', { p_attempt: reset.id }); toast('Game telah direset.'); await reload() } catch (e) { toast((e as Error).message, true) } setReset(null) }}>
        <p>{reset.text}. Markah ini akan dibuang secara kekal dan kumpulan perlu menjawab semula.</p></Confirm>}
      {podium && <Podium groups={[...d.groups].sort(byRank).filter((g) => g.rank)} name={s.class_name} onClose={() => setPodium(false)} />}
    </div>
  )
}
// Checkpoint yang siap dahulu, kemudian baki mengikut giliran.
function doneFirst(g: LiveGroup, d: Live) {
  const fin = g.attempts.filter((a) => a.submitted_at).sort((a, b) => +new Date(a.submitted_at!) - +new Date(b.submitted_at!)).map((a) => d.checkpoints.find((c) => c.game_id === a.game_id)!.no)
  return [...fin, ...routeOf(g.no).filter((n) => !fin.includes(n))].map((n) => `CP${n}`)
}

function Podium({ groups, name, onClose }: { groups: LiveGroup[]; name: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current!.showModal() }, [])
  const spots = [groups[1], groups[0], groups[2]]
  const H = ['h-[24dvh]', 'h-[36dvh]', 'h-[15dvh]']
  return (
    <dialog ref={ref} onClose={onClose} aria-label="Keputusan akhir" className="m-0 h-dvh max-h-none w-screen max-w-none bg-night p-6 text-ink">
      <div className="mx-auto flex h-full max-w-4xl flex-col">
        <h2 className="text-center text-4xl sm:text-5xl">Keputusan {name}</h2>
        {!groups.length ? <p className="flex-1 pt-16 text-center text-xl text-mute">Tiada kumpulan yang menghantar jawapan dalam sesi ini.</p> : (
          <div className="flex flex-1 items-end justify-center gap-3 pt-8">
            {spots.map((g, i) => g ? (
              <div key={g.id} className="flex w-1/3 max-w-60 flex-col items-center">
                <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: [0.9, 1.5, 0.3][i] }} className="relative mb-3 flex flex-col items-center text-center">
                  {i === 1 && <><div className="absolute left-1/2 top-10"><Sparks n={36} /></div></>}
                  <Runner on={i === 1} color={LANE[g.no]} className={i === 1 ? 'size-28' : 'size-20'} /><LaneNo no={g.no} className="mb-2 size-12 text-3xl" /><p className="text-xl font-semibold">{g.name}</p><p className="num text-4xl font-extrabold">{g.score}</p><p className="text-mute">masa {fmtTime(g.duration)}</p>
                </motion.div>
                <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: [0.7, 1.2, 0.1][i], duration: 0.5 }} style={{ transformOrigin: 'bottom' }} className={`grid w-full place-items-start justify-center rounded-t-md pt-3 ${H[i]} ${i === 1 ? 'bg-flare text-night' : 'bg-rail'}`}><span className="num text-6xl font-extrabold">{g.rank}</span></motion.div>
              </div>
            ) : <div key={i} className="w-1/3 max-w-60" />)}
          </div>
        )}
        {groups[3] && <p className="border-t-4 border-white/60 pt-3 text-center text-lg text-mute">Tempat ke-{groups[3].rank}: {groups[3].name}, {groups[3].score} markah</p>}
        <div className="pt-5 text-center"><Btn big kind="main" onClick={onClose}>Tutup podium</Btn></div>
      </div>
    </dialog>
  )
}

import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { guru } from '../lib/api.ts'
import type { QuestionStat } from '../lib/types.ts'
import { fmtDate, fmtTime, pct, useLoad } from '../lib/util.ts'
import { Btn, Loading, Notice } from '../ui/kit.tsx'
import { LaneNo } from '../ui/Track.tsx'
import { ClassTabs, useClasses } from './Students.tsx'

type Data = {
  class_name: string
  groups: { id: string; no: number; name: string }[]
  checkpoints: { no: number; title: string }[]
  sessions: { id: string; started_at: string; ended_at: string | null; ranking: { group_id: string; score: number; max_score: number; duration: number; done: number; rank: number | null }[] }[]
  attempts: { session_id: string; group_id: string; no: number; score: number; max: number; correct: number; total: number; duration: number; late: boolean }[]
  attendance: { session_id: string; group_id: string; name: string; present: boolean }[]
  questions: QuestionStat[]
}
export function Report() {
  const { list, id, pick } = useClasses()
  if (!id) return <Loading />
  return <div className="max-w-6xl space-y-6"><h1 className="text-4xl">Laporan</h1><ClassTabs list={list} value={id} onPick={pick} /><ClassReport key={id} id={id} /></div>
}

const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t]/.test(s) && Number.isNaN(+s) ? `'${s}` : s).replace(/"/g, '""')}"` }
function csv(d: Data, sid: string) {
  const rows = [['Kelas', 'Sesi', 'Kumpulan', 'Murid', 'Hadir', ...d.checkpoints.map((c) => `CP${c.no}`), 'Jumlah', 'Markah penuh', 'Peratus', 'Masa (saat)', 'Kedudukan']] as unknown[][]
  for (const s of d.sessions.filter((x) => !sid || x.id === sid))
    for (const t of d.attendance.filter((x) => x.session_id === s.id)) {
      const g = d.groups.find((x) => x.id === t.group_id), r = s.ranking.find((x) => x.group_id === t.group_id)
      const mark = (n: number) => (t.present ? d.attempts.find((a) => a.session_id === s.id && a.group_id === t.group_id && a.no === n)?.score ?? '' : '')
      rows.push([d.class_name, fmtDate(s.started_at), g?.name ?? '', t.name, t.present ? 'Ya' : 'Tidak', ...d.checkpoints.map((c) => mark(c.no)), ...(t.present && r ? [r.score, r.max_score, pct(r.score, r.max_score), r.duration, r.rank ?? ''] : ['', '', '', '', ''])])
    }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  a.download = `Energy Quest ${d.class_name.replace(/[^\w -]/g, '')}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const tip = { contentStyle: { background: '#07142b', border: '1px solid #2a4680', borderRadius: 6 }, labelStyle: { color: '#f3f7ff' }, itemStyle: { color: '#f3f7ff' } }
const axis = { stroke: '#2a4680', tick: { fill: '#a9bddf', fontSize: 14 }, tickLine: false }

function ClassReport({ id }: { id: string }) {
  const [sid, setSid] = useState('')
  const { data: d, error } = useLoad<Data>(() => guru('report', { p_class: id, p_session: sid || null }), [id, sid])
  if (!d) return error ? <Notice tone="error">{error}</Notice> : <Loading />
  const att = d.attempts.filter((a) => !sid || a.session_id === sid)
  if (!d.sessions.length) return <p className="text-mute">Kelas ini belum ada sesi. Laporan akan tersedia selepas sesi pertama.</p>
  const sum = (l: Data['attempts']) => ({ score: l.reduce((n, a) => n + a.score, 0), max: l.reduce((n, a) => n + a.max, 0) })
  const p = (l: Data['attempts']) => { const s = sum(l); return pct(s.score, s.max) }
  const cps = d.checkpoints.map((c) => { const l = att.filter((a) => a.no === c.no); return { name: `CP${c.no}`, title: c.title, purata: p(l), n: l.length, masa: l.length ? Math.round(l.reduce((n, a) => n + a.duration, 0) / l.length) : null } })
  const trend = d.sessions.filter((s) => d.attempts.some((a) => a.session_id === s.id)).map((s, i) => ({ name: `Sesi ${i + 1}`, date: fmtDate(s.started_at), purata: p(d.attempts.filter((a) => a.session_id === s.id)) }))
  const hard = d.questions.filter((q) => q.correct < q.total).slice(0, 10)
  const one = d.sessions.find((s) => s.id === sid)
  const groups = d.groups.map((g) => { const l = att.filter((a) => a.group_id === g.id); return { ...g, ...sum(l), l, rank: one?.ranking.find((r) => r.group_id === g.id)?.rank, time: l.reduce((n, a) => n + a.duration, 0), names: sid ? d.attendance.filter((t) => t.session_id === sid && t.group_id === g.id) : [] } })
  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center gap-2">
        <select aria-label="Pilih sesi" className="field max-w-80" value={sid} onChange={(e) => setSid(e.target.value)}><option value="">Semua sesi ({d.sessions.length})</option>{[...d.sessions].reverse().map((s) => <option key={s.id} value={s.id}>{fmtDate(s.started_at)}{s.ended_at ? '' : ' (sedang berjalan)'}</option>)}</select>
        <Btn kind="main" onClick={() => csv(d, sid)}>Muat turun CSV</Btn><Btn onClick={() => print()}>Cetak atau simpan PDF</Btn>
      </div>
      <p className="hidden print:block">{d.class_name}, {one ? fmtDate(one.started_at) : `semua sesi (${d.sessions.length})`}</p>

      {!att.length ? <p className="text-mute">Tiada jawapan dihantar dalam sesi ini.</p> : <>
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="panel p-5">
            <h2 className="text-xl">Prestasi setiap checkpoint</h2><p className="mb-4 text-mute">Purata markah semua kumpulan (%)</p>
            <div className="h-64"><ResponsiveContainer><BarChart data={cps} margin={{ top: 22, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#2a4680" strokeOpacity={0.6} /><XAxis dataKey="name" {...axis} /><YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...axis} axisLine={false} />
              <Tooltip {...tip} cursor={{ fill: '#122a58' }} formatter={(v, _n, x) => [`${v}% (${x.payload.n} hantaran)`, x.payload.title]} />
              <Bar dataKey="purata" isAnimationActive={false} fill="#4aa8ff" radius={[4, 4, 0, 0]} maxBarSize={52}><LabelList dataKey="purata" position="top" fill="#f3f7ff" formatter={(v) => `${v}%`} /></Bar></BarChart></ResponsiveContainer></div>
          </section>
          <section className="panel p-5">
            <h2 className="text-xl">Kemajuan antara sesi</h2><p className="mb-4 text-mute">Purata markah kelas (%)</p>
            {trend.length < 2 ? <p className="py-16 text-center text-mute">Graf ini memerlukan sekurang-kurangnya 2 sesi.</p> : (
              <div className="h-64"><ResponsiveContainer><LineChart data={trend} margin={{ top: 22, right: 16, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#2a4680" strokeOpacity={0.6} /><XAxis dataKey="name" {...axis} padding={{ left: 20, right: 20 }} /><YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...axis} axisLine={false} />
                <Tooltip {...tip} formatter={(v) => [`${v}%`, 'Purata']} labelFormatter={(l, x) => `${l}, ${x[0]?.payload.date ?? ''}`} />
                <Line dataKey="purata" isAnimationActive={false} stroke="#4aa8ff" strokeWidth={2} dot={{ r: 5, fill: '#4aa8ff', stroke: '#0b1d3f', strokeWidth: 2 }} activeDot={{ r: 7 }} /></LineChart></ResponsiveContainer></div>)}
          </section>
        </div>
        <section className="panel p-5">
          <h2 className="mb-1 text-xl">Markah kumpulan</h2><p className="mb-3 text-mute">Semua ahli yang hadir menerima markah kumpulan. {!sid && 'Angka ini menggabungkan semua sesi.'}</p>
          <div className="overflow-x-auto"><table className="data min-w-[680px]">
            <thead><tr>{sid && <th>Kedudukan</th>}<th>Kumpulan</th>{d.checkpoints.map((c) => <th key={c.no}>CP{c.no}</th>)}<th>Jumlah</th><th>Peratus</th><th>Masa</th></tr></thead>
            <tbody>{[...groups].sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9) || a.no - b.no).map((g) => (
              <tr key={g.id}>{sid && <td className="num text-xl font-bold">{g.rank ?? '–'}</td>}
                <td><span className="flex items-center gap-2"><LaneNo no={g.no} className="size-7 text-base" />{g.name}</span>{g.names.length > 0 && <span className="mt-1 block max-w-md text-sm text-mute">{g.names.map((t, i) => <span key={i}>{i > 0 && ', '}{t.present ? t.name : <s>{t.name}</s>}</span>)}</span>}</td>
                {d.checkpoints.map((c) => { const s = sum(g.l.filter((a) => a.no === c.no)); return <td key={c.no} className="num">{s.max ? `${s.score}/${s.max}` : '–'}</td> })}
                <td className="num font-bold">{g.score}/{g.max}</td><td className="num">{g.max ? `${pct(g.score, g.max)}%` : '–'}</td><td className="num">{g.max ? fmtTime(g.time) : '–'}</td></tr>))}</tbody>
          </table></div>
        </section>
        <section className="panel p-5">
          <h2 className="mb-3 text-xl">Masa dan hantaran checkpoint</h2>
          <table className="data"><thead><tr><th>Checkpoint</th><th>Hantaran</th><th>Purata markah</th><th>Purata masa</th></tr></thead>
            <tbody>{cps.map((c) => <tr key={c.name}><td><b className="num">{c.name}</b> {c.title}</td><td className="num">{c.n}</td><td className="num">{c.n ? `${c.purata}%` : '–'}</td><td className="num">{fmtTime(c.masa)}</td></tr>)}</tbody></table>
        </section>
        <section className="panel p-5">
          <h2 className="mb-1 text-xl">Soalan yang sukar</h2><p className="mb-3 text-mute">Disusun daripada peratus jawapan salah tertinggi.</p>
          {!hard.length ? <p>Tiada jawapan salah.</p> : (
            <div className="overflow-x-auto"><table className="data min-w-[640px]"><thead><tr><th>CP</th><th>Soalan</th><th>Jawapan betul</th><th>Salah</th></tr></thead>
              <tbody>{hard.map((q) => <tr key={q.no + q.label + q.part}><td className="num font-bold">{q.no}</td><td>{q.label}{q.part && <span className="text-mute"> ({q.part === 'cari' ? 'mencari kesalahan' : 'pembetulan'})</span>}</td><td>{q.answer}</td><td className="num whitespace-nowrap">{pct(q.total - q.correct, q.total)}% <span className="text-mute">({q.total - q.correct}/{q.total})</span></td></tr>)}</tbody></table></div>)}
        </section>
      </>}
    </div>
  )
}

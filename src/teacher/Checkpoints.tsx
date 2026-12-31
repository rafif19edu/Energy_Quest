import { useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { guru } from '../lib/api.ts'
import { TYPE_NAME, type Checkpoint, type GameRow } from '../lib/types.ts'
import { useLoad } from '../lib/util.ts'
import { Btn, Field, Loading, Notice, toast } from '../ui/kit.tsx'

export const qrUrl = (t: string) => `${location.origin}/cp/${t}`
const load = async () => { const [cps, games] = await Promise.all([guru<Checkpoint[]>('checkpoints'), guru<GameRow[]>('games')]); return { cps, games } }
export function Checkpoints() {
  const { data, error, reload } = useLoad(load, [])
  if (!data) return error ? <Notice tone="error">{error}</Notice> : <Loading />
  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center gap-3"><h1 className="flex-1 text-4xl">Checkpoint</h1><Link to="/guru/cetak/qr" className="inline-flex min-h-11 items-center rounded-md bg-electric px-4 font-semibold text-night">Cetak semua QR</Link></div>
      {['localhost', '127.0.0.1'].includes(location.hostname) && <Notice tone="warn">Anda membuka website melalui localhost, jadi QR ini tidak boleh dibuka pada telefon. Buka alamat Network yang dipaparkan dalam terminal, atau cetak QR selepas deploy.</Notice>}
      {data.cps.map((c) => <Card key={c.id} c={c} games={data.games} onSaved={reload} />)}
    </div>
  )
}
function Card({ c, games, onSaved }: { c: Checkpoint; games: GameRow[]; onSaved: () => void }) {
  const [v, set] = useState(c)
  const [busy, setBusy] = useState(false)
  const dirty = JSON.stringify(v) !== JSON.stringify(c)
  const save = async () => {
    setBusy(true)
    try { await guru('save_checkpoint', { p_id: c.id, p_title: v.title, p_focus: v.focus, p_instructions: v.instructions, p_game: v.game_id }); toast(`CP${c.no} telah disimpan.`); onSaved() } catch (e) { toast((e as Error).message, true) } finally { setBusy(false) }
  }
  return (
    <section className="panel grid gap-5 p-5 md:grid-cols-[1fr_auto]">
      <div className="space-y-4">
        <h2 className="text-2xl"><span className="text-electric">CP{c.no}</span> {c.title}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama checkpoint"><input className="field" maxLength={60} value={v.title} onChange={(e) => set({ ...v, title: e.target.value })} /></Field>
          <Field label="Game"><select className="field" value={v.game_id ?? ''} onChange={(e) => set({ ...v, game_id: e.target.value || null })}><option value="">Tiada game</option>{games.filter((g) => g.status === 'published' && (!g.checkpoint_no || g.checkpoint_no === c.no)).map((g) => <option key={g.id} value={g.id}>{g.title} ({TYPE_NAME[g.type]})</option>)}</select></Field>
        </div>
        <Field label="Fokus pembelajaran"><input className="field" value={v.focus} onChange={(e) => set({ ...v, focus: e.target.value })} /></Field>
        <Field label="Arahan di stesen"><textarea className="field" rows={2} value={v.instructions} onChange={(e) => set({ ...v, instructions: e.target.value })} /></Field>
        <Btn kind="go" disabled={!dirty || !v.title.trim()} busy={busy} onClick={save}>Simpan</Btn>
      </div>
      <div className="text-center"><div className="inline-block rounded-md bg-white p-3"><QRCodeSVG value={qrUrl(c.qr_token)} size={150} /></div><p className="mt-2 text-sm text-mute">Kod stesen</p><p className="num text-2xl font-extrabold tracking-wider">{c.qr_token}</p></div>
    </section>
  )
}
export function PrintQR() {
  const { data } = useLoad<Checkpoint[]>(() => guru('checkpoints'), [])
  if (!data) return <Loading />
  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center gap-3"><h1 className="flex-1 text-3xl">Cetak QR checkpoint</h1><Link to="/guru/checkpoint" className="inline-flex min-h-11 items-center rounded-md bg-deck px-4 font-semibold">Kembali</Link><Btn kind="go" onClick={() => print()}>Cetak 4 halaman</Btn></div>
      <div className="grid gap-6 lg:grid-cols-2 print:block">
        {data.map((c) => (
          <div key={c.id} className="sheet flex flex-col items-center rounded-md bg-white px-6 py-10 text-center text-black print:min-h-[250mm] print:justify-center">
            <p className="num text-8xl font-extrabold">CP{c.no}</p><p className="display mb-8 mt-2 text-4xl font-bold">{c.title}</p>
            <QRCodeSVG value={qrUrl(c.qr_token)} size={420} className="h-auto w-full max-w-[420px]" />
            <p className="mt-8 text-xl">Scan QR ini dengan telefon kumpulan anda.</p><p className="mt-2 text-xl">Jika kamera gagal, masukkan kod <b className="num text-3xl tracking-wider">{c.qr_token}</b></p>
          </div>
        ))}
      </div>
    </div>
  )
}

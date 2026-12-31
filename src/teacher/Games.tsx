import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { guru } from '../lib/api.ts'
import { TYPE_NAME, type GameRow, type GameType } from '../lib/types.ts'
import { useLoad } from '../lib/util.ts'
import { Btn, Confirm, Loading, Notice, Sample, toast } from '../ui/kit.tsx'

const ABOUT: Record<GameType, string> = {
  crossword: 'Mengingat istilah (C1)', matching: 'Memahami hubungan konsep (C2)', quiz: 'Mengaplikasi dalam situasi atlet (C3)', spoterror: 'Mengesan dan membetulkan fakta (C2, C3)',
}
export function Games() {
  const nav = useNavigate()
  const { data, error, reload } = useLoad<GameRow[]>(() => guru('games'), [])
  const [del, setDel] = useState<GameRow | null>(null)
  const copy = async (g: GameRow) => {
    try {
      const id = await guru<string>('save_game', { p_id: null, p_type: g.type, p_title: `${g.title} (salinan)`.slice(0, 80), p_instructions: g.instructions, p_bloom: g.bloom, p_points: g.points, p_content: g.content, p_status: 'draft' })
      toast('Game telah disalin sebagai draf.')
      nav(`/guru/game/${id}`)
    } catch (e) { toast((e as Error).message, true) }
  }
  return (
    <div className="max-w-5xl space-y-8">
      <h1 className="text-4xl">Game Creator</h1>
      <section>
        <h2 className="mb-3 text-xl">Bina game baru</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(TYPE_NAME) as GameType[]).map((t) => <Link key={t} to={`/guru/game/baru?jenis=${t}`} className="rounded-md bg-deck px-4 py-3 hover:bg-rail"><span className="display block text-lg font-semibold">{TYPE_NAME[t]}</span><span className="text-mute">{ABOUT[t]}</span></Link>)}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-xl">Game anda</h2>
        {error && <Notice tone="error">{error}</Notice>}
        {!data && !error && <Loading />}
        {data?.some((g) => g.sample) && <div className="mb-3"><Notice tone="warn">Game berlabel Contoh mengandungi soalan ujian. Semak dan simpan semula untuk membuang label itu.</Notice></div>}
        <ul className="divide-y divide-rail/60 border-y border-rail/60">
          {data?.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className="num w-12 text-lg font-bold text-electric">{g.checkpoint_no ? `CP${g.checkpoint_no}` : '–'}</span>
              <span className="min-w-52 flex-1"><span className="block text-lg">{g.title} {g.sample && <Sample />}</span><span className="text-mute">{TYPE_NAME[g.type]}, markah penuh {g.items * g.points}, {g.status === 'draft' ? 'draf' : 'diterbitkan'}</span></span>
              {g.locked ? <span className="text-flare">Sedang digunakan dalam sesi</span> : <Link to={`/guru/game/${g.id}`} className="inline-flex min-h-11 items-center rounded-md bg-deck px-4 font-semibold hover:bg-rail">Edit</Link>}
              <Btn onClick={() => copy(g)}>Salin</Btn>
              {!g.locked && <Btn kind="danger" onClick={() => setDel(g)}>Padam</Btn>}
            </li>
          ))}
        </ul>
      </section>
      {del && <Confirm title={`Padam ${del.title}?`} yes="Padam game" kind="danger" onClose={() => setDel(null)} onYes={async () => { try { const r = await guru<string>('delete_game', { p_id: del.id }); toast(r === 'archived' ? 'Game disembunyikan. Rekod markah lama kekal.' : 'Game telah dipadam.'); await reload() } catch (e) { toast((e as Error).message, true) } setDel(null) }}>
        {del.checkpoint_no && <p className="mb-2 text-flare">Game ini berada di CP{del.checkpoint_no}. Checkpoint itu akan kosong sehingga anda memilih game lain.</p>}<p>Game tidak boleh dipulihkan selepas dipadam. Rekod markah lama tidak terjejas.</p></Confirm>}
    </div>
  )
}

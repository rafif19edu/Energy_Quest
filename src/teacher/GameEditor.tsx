import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { GameBoard } from '../games/GameBoard.tsx'
import { previewContent, previewLock } from '../games/logic.ts'
import { guru } from '../lib/api.ts'
import { buildCrossword, cleanWord } from '../lib/crossword.ts'
import { TYPE_NAME, type Answers, type Content, type CrosswordContent, type GameRow, type GameType, type MatchingContent, type PubSpot, type QuizContent, type SpotContent } from '../lib/types.ts'
import { uid } from '../lib/util.ts'
import { Btn, Dialog, Field, Loading, Notice, toast } from '../ui/kit.tsx'

const blank: Record<GameType, () => Content> = {
  crossword: () => ({ words: Array.from({ length: 4 }, () => ({ id: uid(), answer: '', clue: '' })), layout: { rows: 0, cols: 0, entries: [] } }),
  matching: () => ({ pairs: Array.from({ length: 4 }, () => ({ id: uid(), left: '', right: '' })) }),
  quiz: () => ({ questions: [newQ()] }),
  spoterror: () => ({ statements: Array.from({ length: 5 }, () => ({ id: uid(), text: '', image: null, image_alt: null, wrong: false })) }),
}
const newQ = () => ({ id: uid(), scenario: '', q: '', options: ['', '', ''], answer: 0, explain: '' })
const HOW: Record<GameType, string> = {
  crossword: 'Baca klu, kemudian isi istilah yang betul dalam petak.', matching: 'Tekan satu item di kiri, kemudian tekan pasangannya di kanan.',
  quiz: 'Baca situasi atlet, kemudian pilih jawapan yang paling tepat.', spoterror: 'Pilih kenyataan yang salah, sahkan pilihan, kemudian pilih pembetulan yang tepat.',
}
const dup = (a: string[]) => new Set(a.map((x) => x.trim().toLowerCase())).size !== a.length

// Semak dan kemaskan kandungan sebelum diterbitkan.
function check(type: GameType, c: Content): { errors: string[]; content: Content } {
  const errors: string[] = []
  if (type === 'crossword') {
    const words = (c as CrosswordContent).words.map((w) => ({ ...w, answer: cleanWord(w.answer), clue: w.clue.trim() }))
    words.forEach((w, i) => {
      if (w.answer.length < 2) errors.push(`Perkataan ${i + 1}: jawapan perlu sekurang-kurangnya 2 huruf.`)
      if (w.answer.length > 14) errors.push(`Perkataan ${i + 1}: jawapan maksimum 14 huruf supaya muat pada telefon.`)
      if (!w.clue) errors.push(`Perkataan ${i + 1}: klu masih kosong.`)
    })
    if (words.length < 2) errors.push('Tambah sekurang-kurangnya 2 perkataan.')
    if (dup(words.map((w) => w.answer))) errors.push('Ada jawapan yang sama. Setiap perkataan mesti berbeza.')
    return { errors, content: { words, layout: buildCrossword(words) } }
  }
  if (type === 'matching') {
    const pairs = (c as MatchingContent).pairs.map((p) => ({ ...p, left: p.left.trim(), right: p.right.trim() }))
    pairs.forEach((p, i) => { if (!p.left || !p.right) errors.push(`Pasangan ${i + 1}: isi kedua-dua belah.`) })
    if (pairs.length < 2) errors.push('Tambah sekurang-kurangnya 2 pasangan.')
    if (dup(pairs.map((p) => p.left)) || dup(pairs.map((p) => p.right))) errors.push('Ada item yang sama. Setiap item mesti berbeza supaya hanya ada satu padanan betul.')
    return { errors, content: { pairs } }
  }
  if (type === 'quiz') {
    const questions = (c as QuizContent).questions.map((q) => ({ ...q, scenario: q.scenario.trim(), q: q.q.trim(), options: q.options.map((o) => o.trim()), explain: q.explain.trim() }))
    questions.forEach((q, i) => {
      if (!q.q) errors.push(`Soalan ${i + 1}: soalan masih kosong.`)
      if (q.options.some((o) => !o)) errors.push(`Soalan ${i + 1}: isi semua pilihan jawapan.`)
      else if (dup(q.options)) errors.push(`Soalan ${i + 1}: ada pilihan jawapan yang sama.`)
    })
    if (!questions.length) errors.push('Tambah sekurang-kurangnya 1 soalan.')
    return { errors, content: { questions } }
  }
  const statements = (c as SpotContent).statements.map((s) => ({
    id: s.id, text: s.text.trim(), image: s.image, image_alt: s.image ? (s.image_alt ?? '').trim() : null, wrong: s.wrong,
    ...(s.wrong ? { corrections: (s.corrections ?? []).map((x) => x.trim()), answer: s.answer ?? 0, explain: (s.explain ?? '').trim() } : {}),
  }))
  statements.forEach((s, i) => {
    if (!s.text) errors.push(`Kenyataan ${i + 1}: teks masih kosong.`)
    if (s.image && !s.image_alt) errors.push(`Kenyataan ${i + 1}: isi penerangan gambar.`)
    if (s.wrong && s.corrections!.some((x) => !x)) errors.push(`Kenyataan ${i + 1}: isi semua pilihan pembetulan.`)
    else if (s.wrong && dup(s.corrections!)) errors.push(`Kenyataan ${i + 1}: ada pilihan pembetulan yang sama.`)
  })
  const n = statements.filter((s) => s.wrong).length
  if (!n) errors.push('Tandakan sekurang-kurangnya satu kenyataan sebagai salah.')
  if (n === 5) errors.push('Sekurang-kurangnya satu kenyataan mesti betul.')
  return { errors, content: { statements } }
}

export function GameEditor() {
  const { id = '' } = useParams()
  const [q] = useSearchParams()
  const nav = useNavigate()
  const fresh = id === 'baru'
  const [g, setG] = useState<Pick<GameRow, 'type' | 'title' | 'instructions' | 'bloom' | 'points' | 'content' | 'checkpoint_no'> | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [show, setShow] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [locked, setLocked] = useState(false)
  useEffect(() => {
    if (fresh) {
      const t = (q.get('jenis') ?? 'quiz') as GameType
      const type = t in TYPE_NAME ? t : 'quiz'
      return setG({ type, title: '', instructions: HOW[type], bloom: { crossword: 'C1', matching: 'C2', quiz: 'C3', spoterror: 'C2/C3' }[type], points: 10, content: blank[type](), checkpoint_no: null })
    }
    guru<GameRow[]>('games').then((all) => { const x = all.find((y) => y.id === id); if (!x) { toast('Game tidak dijumpai.', true); return nav('/guru/game') } setLocked(x.locked); setG(x) }).catch((e) => setErrors([e.message]))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!g) return errors.length ? <Notice tone="error">{errors[0]}</Notice> : <Loading />

  const setC = (content: Content) => setG({ ...g, content })
  const save = async (status: 'draft' | 'published') => {
    const c = check(g.type, g.content)
    const errs = [...(g.title.trim() ? [] : ['Isi tajuk game.']), ...(g.points >= 1 && g.points <= 100 ? [] : ['Markah setiap item mesti antara 1 hingga 100.']), ...(status === 'published' ? c.errors : [])]
    setErrors(errs)
    if (errs.length) return window.scrollTo({ top: 0, behavior: 'smooth' })
    setBusy(true)
    try {
      await guru('save_game', { p_id: fresh ? null : id, p_type: g.type, p_title: g.title, p_instructions: g.instructions, p_bloom: g.bloom, p_points: g.points, p_content: c.content, p_status: status })
      toast(status === 'published' ? 'Game telah diterbitkan.' : 'Draf telah disimpan.')
      nav('/guru/game')
    } catch (e) { setErrors([(e as Error).message]); window.scrollTo({ top: 0 }) } finally { setBusy(false) }
  }
  const preview = () => { const c = check(g.type, g.content); setErrors(c.errors); if (c.errors.length) window.scrollTo({ top: 0, behavior: 'smooth' }); else setShow(c.content) }
  return (
    <div className="max-w-4xl space-y-6 pb-24">
      <div><h1 className="text-3xl">{fresh ? 'Game baru' : 'Edit game'}</h1><p className="text-mute">{TYPE_NAME[g.type]}{g.checkpoint_no ? `, digunakan di CP${g.checkpoint_no}` : ''}</p></div>
      {locked && <Notice tone="warn">Game ini sedang digunakan dalam sesi, jadi perubahan tidak boleh disimpan.</Notice>}
      {errors.length > 0 && <Notice tone="error"><p className="font-semibold">Betulkan perkara ini dahulu:</p><ul className="list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul></Notice>}
      <div className="panel grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Tajuk"><input className="field" maxLength={80} value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Markah setiap item"><input className="field" type="number" min={1} max={100} value={g.points} onChange={(e) => setG({ ...g, points: +e.target.value })} /></Field>
          <Field label="Aras Bloom"><select className="field" value={g.bloom} onChange={(e) => setG({ ...g, bloom: e.target.value })}>{['C1', 'C2', 'C3', 'C2/C3'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        </div>
        <div className="sm:col-span-2"><Field label="Arahan kepada murid"><textarea className="field" rows={2} value={g.instructions} onChange={(e) => setG({ ...g, instructions: e.target.value })} /></Field></div>
      </div>
      {g.type === 'crossword' && <WordForm c={g.content as CrosswordContent} set={setC} />}
      {g.type === 'matching' && <PairForm c={g.content as MatchingContent} set={setC} />}
      {g.type === 'quiz' && <QuizForm c={g.content as QuizContent} set={setC} />}
      {g.type === 'spoterror' && <SpotForm c={g.content as SpotContent} set={setC} />}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-rail bg-night/95 px-4 py-3 lg:left-56 lg:px-8">
        <div className="flex max-w-4xl flex-wrap justify-end gap-2">
          <Btn onClick={() => nav('/guru/game')}>Batal</Btn><Btn onClick={preview}>Pratonton</Btn>
          {!g.checkpoint_no && <Btn disabled={locked} busy={busy} onClick={() => save('draft')}>Simpan draf</Btn>}
          <Btn kind="go" disabled={locked} busy={busy} onClick={() => save('published')}>Terbitkan</Btn>
        </div>
      </div>
      {show != null && <Preview type={g.type} content={show as Content} onClose={() => setShow(null)} />}
    </div>
  )
}

function Preview({ type, content, onClose }: { type: GameType; content: Content; onClose: () => void }) {
  const [pub, setPub] = useState(() => previewContent(type, content))
  const [state, set] = useState<Answers>({})
  return (
    <Dialog title="Pratonton" onClose={onClose} wide>
      <p className="mb-4 text-mute">Beginilah game ini pada telefon murid. Jawapan di sini tidak direkodkan.</p>
      <div className="max-h-[65dvh] overflow-y-auto pr-1"><GameBoard type={type} content={pub} state={state} set={set} onLock={async (s) => setPub({ ...(pub as PubSpot), ...previewLock(content as SpotContent, s) })} /></div>
      <div className="mt-4 text-right"><Btn onClick={onClose}>Tutup pratonton</Btn></div>
    </Dialog>
  )
}

function Item({ n, label, onDel, children }: { n: number; label: string; onDel?: () => void; children: ReactNode }) {
  return (
    <fieldset className="panel p-5">
      <div className="mb-3 flex items-center justify-between"><legend className="display text-lg font-semibold">{label} {n}</legend>{onDel && <Btn kind="line" onClick={onDel}>Buang</Btn>}</div>
      {children}
    </fieldset>
  )
}
const swap = <T,>(a: T[], i: number, v: Partial<T>) => a.map((x, n) => (n === i ? { ...x, ...v } : x))

function WordForm({ c, set }: { c: CrosswordContent; set: (c: Content) => void }) {
  const up = (words: CrosswordContent['words']) => set({ ...c, words })
  return (
    <section className="panel p-5">
      <h2 className="mb-1 text-xl">Perkataan dan klu</h2><p className="mb-4 text-mute">Susunan petak dijana secara automatik. Perkataan yang berkongsi huruf akan bersilang.</p>
      <div className="space-y-3">
        {c.words.map((w, i) => (
          <div key={w.id} className="grid gap-2 sm:grid-cols-[13rem_1fr_auto]">
            <input aria-label={`Jawapan ${i + 1}`} placeholder="Jawapan" className="field num font-bold uppercase" value={w.answer} onChange={(e) => up(swap(c.words, i, { answer: e.target.value.toUpperCase() }))} />
            <input aria-label={`Klu ${i + 1}`} placeholder="Klu" className="field" value={w.clue} onChange={(e) => up(swap(c.words, i, { clue: e.target.value }))} />
            <Btn kind="line" aria-label={`Buang perkataan ${i + 1}`} onClick={() => up(c.words.filter((_, n) => n !== i))}>Buang</Btn>
          </div>
        ))}
      </div>
      <Btn className="mt-4" disabled={c.words.length >= 12} onClick={() => up([...c.words, { id: uid(), answer: '', clue: '' }])}>Tambah perkataan</Btn>
    </section>
  )
}
function PairForm({ c, set }: { c: MatchingContent; set: (c: Content) => void }) {
  return (
    <section className="panel p-5">
      <h2 className="mb-4 text-xl">Pasangan</h2>
      <div className="space-y-3">
        {c.pairs.map((p, i) => (
          <div key={p.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input aria-label={`Kiri ${i + 1}`} placeholder="Item kiri" className="field" value={p.left} onChange={(e) => set({ pairs: swap(c.pairs, i, { left: e.target.value }) })} />
            <input aria-label={`Kanan ${i + 1}`} placeholder="Pasangan di kanan" className="field" value={p.right} onChange={(e) => set({ pairs: swap(c.pairs, i, { right: e.target.value }) })} />
            <Btn kind="line" aria-label={`Buang pasangan ${i + 1}`} onClick={() => set({ pairs: c.pairs.filter((_, n) => n !== i) })}>Buang</Btn>
          </div>
        ))}
      </div>
      <Btn className="mt-4" disabled={c.pairs.length >= 8} onClick={() => set({ pairs: [...c.pairs, { id: uid(), left: '', right: '' }] })}>Tambah pasangan</Btn>
    </section>
  )
}
function Options({ name, label, list, answer, set, max = 4 }: { name: string; label: string; list: string[]; answer: number; set: (l: string[], a: number) => void; max?: number }) {
  return (
    <div>
      <p className="mb-1 font-medium">{label} <span className="font-normal text-mute">(tandakan yang betul)</span></p>
      <div className="space-y-2">
        {list.map((o, k) => (
          <div key={k} className="flex items-center gap-2">
            <input type="radio" name={name} aria-label={`Pilihan ${k + 1} betul`} className="size-6 shrink-0 accent-neon" checked={answer === k} onChange={() => set(list, k)} />
            <input aria-label={`${label} ${k + 1}`} className="field" value={o} onChange={(e) => set(list.map((x, n) => (n === k ? e.target.value : x)), answer)} />
            {list.length > 2 && <Btn kind="line" aria-label={`Buang pilihan ${k + 1}`} onClick={() => set(list.filter((_, n) => n !== k), answer === k ? 0 : answer > k ? answer - 1 : answer)}>Buang</Btn>}
          </div>
        ))}
      </div>
      {list.length < max && <Btn className="mt-2" onClick={() => set([...list, ''], answer)}>Tambah pilihan</Btn>}
    </div>
  )
}
function QuizForm({ c, set }: { c: QuizContent; set: (c: Content) => void }) {
  const up = (i: number, v: Partial<QuizContent['questions'][number]>) => set({ questions: swap(c.questions, i, v) })
  return (
    <div className="space-y-4">
      {c.questions.map((x, i) => (
        <Item key={x.id} n={i + 1} label="Soalan" onDel={c.questions.length > 1 ? () => set({ questions: c.questions.filter((_, n) => n !== i) }) : undefined}>
          <div className="space-y-4">
            <Field label="Situasi atlet" hint="Contoh: Seorang atlet melakukan larian pecut 100 meter."><textarea className="field" rows={2} value={x.scenario} onChange={(e) => up(i, { scenario: e.target.value })} /></Field>
            <Field label="Soalan"><input className="field" value={x.q} onChange={(e) => up(i, { q: e.target.value })} /></Field>
            <Options name={x.id} label="Pilihan jawapan" list={x.options} answer={x.answer} set={(options, answer) => up(i, { options, answer })} />
            <Field label="Penerangan (pilihan)" hint="Dipaparkan bersama jawapan betul."><input className="field" value={x.explain} onChange={(e) => up(i, { explain: e.target.value })} /></Field>
          </div>
        </Item>
      ))}
      <Btn disabled={c.questions.length >= 15} onClick={() => set({ questions: [...c.questions, newQ()] })}>Tambah soalan</Btn>
    </div>
  )
}

// Kecilkan gambar dan simpan bersama game, jadi storan berasingan tidak diperlukan.
async function shrink(f: File): Promise<string> {
  const img = await createImageBitmap(f)
  for (const [size, q] of [[900, 0.75], [700, 0.6], [500, 0.5]]) {
    const k = Math.min(1, size / Math.max(img.width, img.height))
    const cv = document.createElement('canvas')
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k)
    const g = cv.getContext('2d')!
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height)
    g.drawImage(img, 0, 0, cv.width, cv.height)
    const u = cv.toDataURL('image/jpeg', q)
    if (u.length < 200_000) return u
  }
  throw new Error('Gambar terlalu besar. Guna gambar yang lebih kecil.')
}
function SpotForm({ c, set }: { c: SpotContent; set: (c: Content) => void }) {
  const up = (i: number, v: Partial<SpotContent['statements'][number]>) => set({ statements: swap(c.statements, i, v) })
  return (
    <div className="space-y-4">
      <p className="text-mute">Isi 5 kenyataan dan tandakan yang salah. Murid hanya diberitahu bilangan kesalahan.</p>
      {c.statements.map((s, i) => (
        <Item key={s.id} n={i + 1} label="Kenyataan">
          <div className="space-y-4">
            <Field label="Teks"><textarea className="field" rows={2} value={s.text} onChange={(e) => up(i, { text: e.target.value })} /></Field>
            <div className="flex flex-wrap items-end gap-4">
              {s.image && <img src={s.image} alt="" className="h-24 rounded" />}
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-deck px-4 font-semibold focus-within:outline-3 focus-within:outline-neon hover:bg-rail">{s.image ? 'Tukar gambar' : 'Tambah gambar'}
                <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) try { up(i, { image: await shrink(f) }) } catch (x) { toast((x as Error).message || 'Fail ini bukan gambar yang disokong.', true) } }} /></label>
              {s.image && <><Btn kind="line" onClick={() => up(i, { image: null, image_alt: null })}>Buang gambar</Btn><div className="min-w-56 flex-1"><Field label="Penerangan gambar"><input className="field" value={s.image_alt ?? ''} onChange={(e) => up(i, { image_alt: e.target.value })} /></Field></div></>}
            </div>
            <div className="flex gap-2" role="radiogroup" aria-label={`Status kenyataan ${i + 1}`}>
              {[false, true].map((w) => <button key={String(w)} type="button" role="radio" aria-checked={s.wrong === w} onClick={() => up(i, w ? { wrong: true, corrections: s.corrections ?? ['', '', ''], answer: s.answer ?? 0 } : { wrong: false })} className={`min-h-11 rounded-md px-4 font-semibold ${s.wrong === w ? (w ? 'bg-flare text-night' : 'bg-neon text-night') : 'bg-deck'}`}>{w ? 'Kenyataan salah' : 'Kenyataan betul'}</button>)}
            </div>
            {s.wrong && <><Options name={`c${s.id}`} label="Pilihan pembetulan" max={4} list={s.corrections ?? []} answer={s.answer ?? 0} set={(corrections, answer) => up(i, { corrections, answer })} />
              <Field label="Penerangan (pilihan)"><input className="field" value={s.explain ?? ''} onChange={(e) => up(i, { explain: e.target.value })} /></Field></>}
          </div>
        </Item>
      ))}
    </div>
  )
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { GameBoard } from '../games/GameBoard.tsx'
import { countAnswered, toAnswers } from '../games/logic.ts'
import { murid } from '../lib/api.ts'
import { flush, isQueued, loadDraft, saveDraft, submit } from '../lib/offline.ts'
import { play, startMusic, stopMusic, TEMPO } from '../lib/sound.ts'
import { TYPE_NAME, type Answers, type Home, type PubSpot, type Result, type Started } from '../lib/types.ts'
import { fmtTime, useNow } from '../lib/util.ts'
import { Btn, Confirm, Loading, Notice, Sample, SoundBtn, toast } from '../ui/kit.tsx'
import { Runner } from '../ui/Track.tsx'
import { ResultView } from './ResultView.tsx'

type CP = Home['checkpoints'][number]
export function Play() {
  const { game = '' } = useParams()
  const nav = useNavigate()
  const [home, setHome] = useState<Home | null>(null)
  const [run, setRun] = useState<Started | null>(null)
  const [state, setState] = useState<Answers>({})
  const [result, setResult] = useState<{ r: Result; fresh: boolean } | null>(null)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const t0 = useRef(0)
  const touched = useRef(false)
  const cp: CP | undefined = home?.checkpoints.find((c) => c.game.id === game)

  const start = useCallback(async () => {
    setBusy(true)
    try {
      const s = await murid<Started>('start', { p_game: game })
      if (s.submitted) return setResult({ r: await murid<Result>('review', { p_attempt: s.attempt_id }), fresh: false })
      t0.current = Date.now() - s.elapsed * 1000
      setState(loadDraft<Answers>(s.attempt_id, {}))
      setWaiting(isQueued(s.attempt_id))
      setRun(s)
      setError('')
    } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }, [game])

  useEffect(() => {
    let live = true
    setRun(null); setResult(null); setHome(null)
    murid<Home>('home').then((h) => {
      if (!live) return
      setHome(h)
      const c = h.checkpoints.find((x) => x.game.id === game)
      if (!c) setError(h.session ? 'Game ini tiada dalam sesi sekarang.' : 'Sesi belum bermula atau sudah tamat.')
      else if (c.status !== 'belum') void start()
    }).catch((e) => live && setError(e.message))
    return () => { live = false }
  }, [game, start])

  const answered = run ? countAnswered(run.game.type, run.content, state) : 0
  const set = (a: Answers) => { touched.current = true; setState(a); saveDraft(run!.attempt_id, a) }

  // Muzik hanya semasa menjawab; berhenti pada keputusan, atau semasa menunggu internet.
  const music = run && !result && !waiting ? run.game.type : null
  useLayoutEffect(() => {
    if (!music) return
    startMusic(TEMPO[music])
    return stopMusic
  }, [music])

  // Status kepada dashboard guru: setiap 10 saat jika ada perubahan, jika tidak setiap 30 saat.
  const latest = useRef(answered)
  latest.current = answered
  useEffect(() => {
    if (!run || result) return
    let n = 0
    const send = () => {
      if (!touched.current && ++n % 3) return
      const active = touched.current
      touched.current = false
      murid('ping', { p_game: game, p_answered: latest.current, p_active: active }).catch(() => { if (active) touched.current = true })
    }
    const t = setInterval(send, 10000)
    return () => clearInterval(t)
  }, [run, result, game])

  // Hantar semula jawapan yang tertangguh.
  useEffect(() => {
    if (!waiting || !home) return
    const again = () => void flush(home.group.id)
    const got = (e: Event) => {
      const r = (e as CustomEvent<Result | null>).detail
      setWaiting(false)
      if (r?.game_id === game) setResult({ r, fresh: true })
      else if (!r) { toast('Guru telah reset game ini. Mulakan semula.', true); nav('/arena') }
    }
    again()
    const t = setInterval(again, 10000)
    window.addEventListener('online', again)
    window.addEventListener('eq-terhantar', got)
    return () => { clearInterval(t); window.removeEventListener('online', again); window.removeEventListener('eq-terhantar', got) }
  }, [waiting, home, game, nav])

  const send = async () => {
    const r0 = run!
    try {
      const r = await submit(r0.attempt_id, home!.group.id, toAnswers(r0.game.type, r0.content, state), Math.round((Date.now() - t0.current) / 1000))
      if (r) setResult({ r, fresh: true })
      else setWaiting(true)
    } catch (e) {
      const m = (e as Error).message
      if (m.includes('CUBAAN_TIADA')) { toast('Guru telah reset game ini. Mulakan semula.', true); nav('/arena') } else toast(m, true)
    }
    setAsk(false)
  }
  const lock = async (sel: string[]) => {
    const c = await murid<PubSpot>('lock_errors', { p_attempt: run!.attempt_id, p_selected: sel })
    setRun({ ...run!, content: c })
  }

  if (result) return <ResultView r={result.r} fresh={result.fresh} onNext={() => nav('/arena')} />
  if (error) return <main className="mx-auto max-w-lg space-y-4 p-6"><Notice tone="error">{error}</Notice><Btn onClick={() => nav('/arena')}>Kembali ke arena</Btn></main>
  if (!home || !cp) return <Loading />

  if (!run) {
    if (cp.status !== 'belum') return <Loading text="Membuka game…" />
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-6">
        <div className="flex items-center justify-between"><Btn onClick={() => nav('/arena')}>Kembali</Btn><SoundBtn /></div>
        <div className="flex flex-1 flex-col justify-center py-6">
          <Runner color="var(--color-flare)" className="size-24" />
          <p className="num mt-4 text-lg font-bold text-electric">Checkpoint {cp.no}</p>
          <h1 className="text-4xl">{cp.title}</h1>
          <p className="mt-3 text-lg">{cp.instructions}</p>
          <div className="mt-6 border-l-2 border-rail pl-4">
            <h2 className="text-lg">{TYPE_NAME[cp.game.type]} {cp.game.sample && <Sample />}</h2>
            <p className="text-mute">{cp.game.instructions}</p>
            <p className="mt-2">Markah penuh {cp.game.items * cp.game.points}. Tiada had masa, tetapi masa anda direkodkan. Game ini hanya boleh dihantar sekali.</p>
          </div>
        </div>
        {!cp.opened
          ? <Notice tone="warn">Scan QR di stesen CP{cp.no} untuk membuka misi ini.</Notice>
          : <Btn kind="go" big busy={busy} onClick={() => { play('whistle'); void start() }}>Mula game</Btn>}
      </main>
    )
  }

  const c = run.content as PubSpot
  const total = run.game.type === 'spoterror' && c.locked ? c.locked.length + Object.keys(c.corrections ?? {}).length : run.game.items
  const needLock = run.game.type === 'spoterror' && !c.locked
  const missing = run.game.type === 'spoterror' ? Object.keys(c.corrections ?? {}).filter((k) => !state[k]).length : total - answered
  return (
    <main className="mx-auto max-w-5xl px-4 pb-28">
      <header className="flex items-center gap-3 py-3">
        <Btn className="px-3" onClick={() => nav('/arena')} aria-label="Kembali ke arena">Keluar</Btn>
        <div className="min-w-0 flex-1"><h1 className="line-clamp-2 text-base">CP{run.checkpoint.no}: {run.game.title}</h1></div>
        <Clock from={t0.current} />
        <SoundBtn />
      </header>
      {waiting ? (
        <section className="mx-auto max-w-lg py-16 text-center">
          <div className="flex justify-center"><Runner on color="var(--color-flare)" className="size-24" /></div>
          <h2 className="mt-3 text-2xl">Jawapan disimpan. Menunggu internet.</h2>
          <p className="mt-2 text-mute">Jawapan anda selamat pada telefon ini dan akan dihantar sendiri apabila internet kembali. Jangan tutup browser.</p>
          <Btn className="mt-5" onClick={() => void flush(home.group.id)}>Cuba hantar sekarang</Btn>
        </section>
      ) : <GameBoard type={run.game.type} content={run.content} state={state} set={set} onLock={lock} />}
      {!waiting && !needLock && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-rail bg-night/95 px-4 py-3">
          <div className="mx-auto flex max-w-5xl items-center gap-4">
            <p className="flex-1" aria-live="polite"><b className="num text-xl">{run.game.type === 'spoterror' ? Object.keys(c.corrections ?? {}).length - missing : answered}</b> <span className="text-mute">daripada {run.game.type === 'spoterror' ? Object.keys(c.corrections ?? {}).length : total} dijawab</span></p>
            <Btn kind={missing ? 'main' : 'go'} onClick={() => setAsk(true)}>Hantar jawapan</Btn>
          </div>
        </div>
      )}
      {ask && (
        <Confirm title="Hantar jawapan?" yes="Hantar jawapan" onClose={() => setAsk(false)} onYes={send}>
          {missing > 0 && <p className="mb-2 font-medium text-flare">{missing} item belum dijawab dan akan dikira salah.</p>}
          <p>Jawapan tidak boleh ditukar selepas dihantar. Pastikan semua ahli kumpulan bersetuju.</p>
        </Confirm>
      )}
    </main>
  )
}
function Clock({ from }: { from: number }) {
  const now = useNow()
  return <span className="num text-lg text-mute" aria-label="Masa berjalan">{fmtTime(Math.max(0, (now - from) / 1000))}</span>
}

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { murid, setToken } from '../lib/api.ts'
import { flush } from '../lib/offline.ts'
import { play } from '../lib/sound.ts'
import { TYPE_NAME, type Home } from '../lib/types.ts'
import { fmtTime, useLoad } from '../lib/util.ts'
import { Medal, Sparks } from '../ui/Celebrate.tsx'
import { Btn, Confirm, Loading, Notice, Sample, SoundBtn, toast } from '../ui/kit.tsx'
import { Lane, LaneNo, routeOf, Runner } from '../ui/Track.tsx'
import { Scanner } from './Scanner.tsx'

export function Arena() {
  const { data: h, error, reload } = useLoad<Home>(() => murid('home'), [], 6000)
  const [scan, setScan] = useState(false)
  const [quit, setQuit] = useState(false)
  const nav = useNavigate()
  const was = useRef<string | null | undefined>(undefined)
  const gid = h?.group.id
  useEffect(() => { if (gid) void flush(gid).then(reload) }, [gid, reload])
  useEffect(() => {
    if (!h) return
    if (was.current === null && h.session) play('whistle')
    was.current = h.session?.id ?? null
  }, [h])
  if (!h) return error ? <div className="mx-auto max-w-lg space-y-3 p-6"><Notice tone="error">{error}</Notice><Btn onClick={reload}>Cuba lagi</Btn></div> : <Loading />

  const s = h.session
  const route = routeOf(h.group.no)
  const list = route.map((n) => h.checkpoints.find((c) => c.no === n)!).filter(Boolean)
  const next = h.checkpoints.find((c) => c.status === 'sedang') ?? h.checkpoints.find((c) => c.no === h.next_no)
  const help = async () => {
    try { await murid('help', { p_on: !h.help }); play('bell'); await reload(); toast(h.help ? 'Permintaan bantuan dibatalkan.' : 'Guru telah dimaklumkan.') } catch (e) { toast((e as Error).message, true) }
  }
  return (
    <main className="mx-auto max-w-2xl pb-10">
      <header className="flex items-center gap-3 px-4 py-4">
        <LaneNo no={h.group.no} />
        <div className="min-w-0 flex-1"><h1 className="truncate text-xl">{h.group.name}</h1><p className="text-mute">{h.group.class_name}</p></div>
        <SoundBtn />
        <Btn className="px-3" onClick={() => setQuit(true)}>Keluar</Btn>
      </header>
      {error && <div className="px-4 pb-3"><Notice tone="warn">{error}</Notice></div>}

      {!s && (
        <section className="px-4 py-8 text-center">
          <div className="flex justify-center"><Runner on color={`var(--color-lane${h.group.no})`} className="size-28" /></div>
          {h.last_session && h.done > 0 ? (
            <><h2 className="mt-3 text-2xl">Sesi telah tamat</h2>
              <p className="mt-2 text-lg">{h.rank ? `Kedudukan akhir: tempat ke-${h.rank}` : ''}</p>
              <p className="num text-4xl font-extrabold text-neon">{h.score} / {h.max}</p></>
          ) : (
            <><h2 className="mt-3 text-2xl">Di garisan mula</h2><p className="mx-auto mt-2 max-w-sm text-mute">Misi akan dibuka secara automatik apabila guru memulakan sesi. Biarkan halaman ini terbuka.</p></>
          )}
          <Link to="/rekod" className="mt-5 inline-flex min-h-11 items-center rounded-md bg-deck px-4 font-semibold hover:bg-rail">Lihat rekod kumpulan</Link>
        </section>
      )}

      {s && (
        <>
          <Lane no={h.group.no} progress={h.done / 4} running={h.done < 4} gates={route.map((n) => `CP${n}`)} done={route.filter((n) => h.checkpoints.find((c) => c.no === n)?.status === 'selesai').length} />
          <div className="space-y-6 px-4 pt-5">
            {next && h.done < 4 ? (
              <section>
                <h2 className="text-3xl">{next.status === 'sedang' ? `Sambung CP${next.no}` : next.opened && s.require_scan ? `CP${next.no} sudah dibuka` : `Pergi ke CP${next.no}`}</h2>
                <p className="mt-1 text-lg">{next.title}</p>
                <p className="text-mute">{TYPE_NAME[next.game.type]}</p>
                {next.opened
                  ? <Btn kind="go" big className="mt-4 w-full" onClick={() => nav(`/main/${next.game.id}`)}>{next.status === 'sedang' ? 'Sambung game' : 'Buka misi'}</Btn>
                  : <Btn kind="go" big className="mt-4 w-full" onClick={() => setScan(true)}>Scan QR di stesen</Btn>}
              </section>
            ) : (
              <section className="relative overflow-hidden py-4 text-center">
                <Sparks />
                <div className="flex flex-wrap justify-center gap-2">{route.map((n) => <Medal key={n} no={n} className="w-20" />)}</div>
                <h2 className="mt-4 text-3xl">Semua checkpoint selesai</h2>
                <p className="mt-1 text-mute">Tunggu guru menamatkan sesi untuk keputusan akhir.</p>
              </section>
            )}
            <dl className="grid grid-cols-3 gap-3">
              {[['Markah', `${h.score}`], ['Kedudukan', h.rank ? `ke-${h.rank}` : '–'], ['Masa', h.done ? fmtTime(h.duration) : '–']].map(([k, v]) => (
                <div key={k} className="border-l-2 border-rail pl-3"><dt className="text-mute">{k}</dt><dd className="num text-2xl font-bold">{v}</dd></div>
              ))}
            </dl>
            <section>
              <h2 className="mb-2 text-lg">Giliran stesen</h2>
              <ol className="divide-y divide-rail/60 border-y border-rail/60">
                {list.map((c) => (
                  <li key={c.id}>
                    <button type="button" disabled={!c.opened && c.status === 'belum'} onClick={() => nav(`/main/${c.game.id}`)} className="flex min-h-16 w-full items-center gap-3 py-2.5 text-left disabled:cursor-default">
                      <span className={`num w-12 text-lg font-bold ${c.status === 'selesai' ? 'text-neon' : c.no === next?.no ? 'text-electric' : 'text-mute'}`}>CP{c.no}</span>
                      <span className="min-w-0 flex-1"><span className="block">{c.title} {c.game.sample && <Sample />}</span><span className="block text-sm text-mute">{TYPE_NAME[c.game.type]}</span></span>
                      <span className="text-right">
                        {c.attempt ? <span className="num text-lg font-bold">{c.attempt.score}/{c.attempt.max}</span> : <span className={c.status === 'sedang' ? 'text-flare' : 'text-mute'}>{c.status === 'sedang' ? 'Sedang main' : c.opened && s.require_scan ? 'Dibuka' : 'Belum mula'}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              {s.require_scan && h.done < 4 && <Btn className="mt-3 w-full" onClick={() => setScan(true)}>Scan stesen lain</Btn>}
            </section>
            <section>
              <h2 className="mb-1 text-lg">Ahli kumpulan</h2>
              <p className="text-mute">{h.group.members.join(', ') || 'Belum ada ahli.'}</p>
            </section>
            <div className="grid grid-cols-2 gap-2">
              <Btn kind={h.help ? 'danger' : 'line'} onClick={help}>{h.help ? 'Batal bantuan' : 'Minta bantuan'}</Btn>
              <Link to="/rekod" className="inline-flex min-h-11 items-center justify-center rounded-md border border-rail font-semibold hover:bg-deck">Rekod</Link>
            </div>
          </div>
        </>
      )}
      {scan && <Scanner onClose={() => setScan(false)} onCode={(c) => nav(`/cp/${c}`)} />}
      {quit && <Confirm title="Keluar dari kumpulan ini?" yes="Keluar" kind="danger" onClose={() => setQuit(false)} onYes={async () => { try { await murid('logout') } catch { /* keluar juga */ } setToken(null); nav('/') }}>Anda perlu memasukkan kod semula. Kemajuan kumpulan tidak hilang.</Confirm>}
    </main>
  )
}

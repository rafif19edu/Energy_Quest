import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getToken, groupLogin, MODE } from '../lib/api.ts'
import { play } from '../lib/sound.ts'
import { Bolt, Btn, Notice, SoundBtn } from '../ui/kit.tsx'
import { LANE, Runner } from '../ui/Track.tsx'

const POS = [58, 30, 70, 42]
export function Join() {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [focus, setFocus] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const nav = useNavigate()
  const after = () => { const p = sessionStorage.getItem('eq_qr'); sessionStorage.removeItem('eq_qr'); nav(p ? `/cp/${p}` : '/arena', { replace: true }) }
  useEffect(() => { if (getToken()) after() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const go = async (e: FormEvent) => {
    e.preventDefault()
    if (code.length < 6) return setError('Kod kumpulan ada 6 aksara.')
    setBusy(true)
    try { await groupLogin(code); play('whistle'); after() } catch (x) { setError((x as Error).message); play('wrong') } finally { setBusy(false) }
  }
  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 pt-4 sm:px-8">
        <p className="flex items-center gap-2 text-mute"><Bolt className="size-5 text-neon" />Sains Sukan: Penghasilan Tenaga</p>
        <SoundBtn />
      </header>
      <h1 className="px-4 pb-5 pt-6 text-[clamp(3.2rem,15vw,8.5rem)] font-extrabold leading-[0.86] sm:px-8" style={{ fontStretch: '125%' }}>Energy<br />Quest</h1>

      <div aria-hidden className="relative">
        {[1, 2, 3, 4].map((n, i) => (
          <div key={n} className="lane relative flex h-[clamp(52px,9vh,84px)] items-stretch overflow-hidden">
            <span className="num grid w-12 place-items-center text-3xl font-extrabold text-white sm:w-20" style={{ background: LANE[n] }}>{n}</span>
            <div className="relative flex-1" style={{ backgroundImage: 'linear-gradient(90deg, rgb(255 255 255 / .13) 0 46px, transparent 46px)', backgroundSize: '120px 3px', backgroundRepeat: 'repeat-x', backgroundPosition: '0 72%', animation: `dash ${0.75 + i * 0.08}s linear infinite` }}>
              <span className="absolute inset-y-[32%] left-0" style={{ width: `${POS[i]}%`, background: LANE[n], clipPath: 'polygon(0 46%, 100% 0, 100% 100%, 0 54%)', animation: `trail ${1 + i * 0.2}s ease-in-out infinite` }} />
              <Runner on color={LANE[n]} className="absolute bottom-0 h-full" style={{ left: `calc(${POS[i]}% - 24px)` }} />
              {n === 2 && (
                <span className="absolute bottom-1 left-[78%]" style={{ animation: 'bounce-ball .8s cubic-bezier(.3,0,.7,1) infinite' }}>
                  <svg viewBox="0 0 32 32" className="size-7" style={{ animation: 'roll 1.2s linear infinite' }}><circle cx="16" cy="16" r="14" fill="#ff9a3d" /><path d="M2 16h28M16 2v28M6 6c7 6 7 14 0 20M26 6c-7 6-7 14 0 20" stroke="#07142b" strokeWidth="1.8" fill="none" /></svg>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={go} className="mx-auto w-full max-w-lg flex-1 px-4 py-6">
        <label htmlFor="kod" className="mb-2 block text-lg font-semibold">Masukkan kod kumpulan</label>
        <div className="relative">
          <input id="kod" ref={input} value={code} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={6}
            aria-invalid={!!error} aria-describedby={error ? 'kod-ralat' : undefined}
            onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
            onChange={(e) => { const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (v.length > code.length) play('key'); setCode(v); setError('') }}
            className="absolute inset-0 z-10 size-full cursor-text opacity-0" />
          <div aria-hidden className="grid grid-cols-6 gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={`num grid h-16 place-items-center rounded-md border-2 bg-deck text-3xl font-extrabold ${focus && i === Math.min(code.length, 5) ? 'border-neon' : error ? 'border-alarm' : 'border-rail'}`}>{code[i] ?? ''}</span>
            ))}
          </div>
        </div>
        {error && <p id="kod-ralat" role="alert" className="mt-2 font-medium text-alarm">{error}</p>}
        <Btn type="submit" kind="go" big busy={busy} className="mt-4 w-full">Masuk arena</Btn>
        {MODE === 'demo' && <div className="mt-5"><Notice>Mod demo. Kod kumpulan ada dalam halaman guru, bahagian Murid.</Notice></div>}
        <p className="mt-6 text-center"><Link to="/guru" className="inline-block py-2 text-mute underline underline-offset-4 hover:text-ink">Masuk sebagai guru</Link></p>
      </form>
    </main>
  )
}

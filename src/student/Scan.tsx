import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getToken, murid } from '../lib/api.ts'
import { play } from '../lib/sound.ts'
import type { Home } from '../lib/types.ts'
import { Btn, Loading, Notice } from '../ui/kit.tsx'

export function Scan() {
  const { qr = '' } = useParams()
  const nav = useNavigate()
  const [error, setError] = useState('')
  const ran = useRef('')
  const go = async () => {
    setError('')
    if (!getToken()) { sessionStorage.setItem('eq_qr', qr); return nav('/', { replace: true }) }
    try {
      const r = await murid<{ checkpoint_id: string }>('scan', { p_qr: qr })
      const h = await murid<Home>('home')
      play('scan')
      nav(`/main/${h.checkpoints.find((c) => c.id === r.checkpoint_id)!.game.id}`, { replace: true })
    } catch (e) { setError((e as Error).message) }
  }
  useEffect(() => { if (ran.current !== qr) { ran.current = qr; void go() } }, [qr]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!error) return <Loading text="Membuka stesen…" />
  return (
    <main className="mx-auto max-w-lg space-y-4 p-6">
      <h1 className="text-2xl">Stesen tidak dapat dibuka</h1>
      <Notice tone="error">{error}</Notice>
      <div className="flex gap-2"><Btn kind="main" onClick={go}>Cuba lagi</Btn><Btn onClick={() => nav('/arena')}>Kembali ke arena</Btn></div>
    </main>
  )
}

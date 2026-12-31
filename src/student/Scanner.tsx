import { useEffect, useRef, useState, type FormEvent } from 'react'
import jsQR from 'jsqr'
import { Btn, Dialog, Notice } from '../ui/kit.tsx'

export const qrFrom = (s: string) => (s.trim().match(/\/cp\/([A-Za-z0-9]+)/)?.[1] ?? s.trim()).toUpperCase()
export function Scanner({ onCode, onClose }: { onCode: (c: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [cam, setCam] = useState<'wait' | 'on' | 'off'>('wait')
  const [manual, setManual] = useState('')
  const done = useRef(false)
  useEffect(() => {
    let stream: MediaStream | undefined, frame = 0, stop = false
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true })!
    const look = () => {
      const v = video.current
      if (stop || !v) return
      if (v.readyState >= 2 && v.videoWidth) {
        const k = Math.min(1, 480 / v.videoWidth)
        cv.width = v.videoWidth * k; cv.height = v.videoHeight * k
        g.drawImage(v, 0, 0, cv.width, cv.height)
        const hit = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' })
        if (hit && /\/cp\/[A-Za-z0-9]{6}/.test(hit.data) && !done.current) { done.current = true; return onCode(qrFrom(hit.data)) }
      }
      frame = window.setTimeout(look, 160)
    }
    const open = navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' } })
    if (!open) setCam('off')
    else open.then((s) => { stream = s; if (stop) return s.getTracks().forEach((t) => t.stop()); video.current!.srcObject = s; void video.current!.play(); setCam('on'); look() }).catch(() => setCam('off'))
    return () => { stop = true; clearTimeout(frame); stream?.getTracks().forEach((t) => t.stop()) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const send = (e: FormEvent) => { e.preventDefault(); if (manual.trim()) onCode(qrFrom(manual)) }
  return (
    <Dialog title="Scan QR stesen" onClose={onClose}>
      {cam === 'off'
        ? <Notice tone="warn">Kamera tidak dapat dibuka di sini. Guna app kamera telefon, atau taip kod yang tercetak di bawah QR.</Notice>
        : <video ref={video} muted playsInline className="aspect-square w-full rounded-md bg-black object-cover" aria-label="Paparan kamera" />}
      <form onSubmit={send} className="mt-4 flex gap-2">
        <input aria-label="Kod stesen" placeholder="Kod stesen" value={manual} onChange={(e) => setManual(e.target.value.toUpperCase())} className="field num flex-1 text-lg font-bold" autoComplete="off" />
        <Btn type="submit" kind="main">Buka</Btn>
      </form>
      <Btn className="mt-3 w-full" onClick={onClose}>Tutup</Btn>
    </Dialog>
  )
}

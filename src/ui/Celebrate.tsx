import { motion } from 'motion/react'
import { useMemo } from 'react'
import { calm } from '../lib/util.ts'

const COLORS = ['#3df58a', '#4aa8ff', '#ff9a3d', '#ffffff']
export function Sparks({ n = 28 }: { n?: number }) {
  const bits = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, d = 110 + Math.random() * 150
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: (a * 180) / Math.PI, c: COLORS[i % 4], l: 14 + Math.random() * 22 }
  }), [n])
  if (calm()) return null
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {bits.map((b, i) => (
        <motion.span key={i} className="absolute h-1 rounded-full" style={{ width: b.l, background: b.c, rotate: b.r }}
          initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: b.x, y: b.y, opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      ))}
    </div>
  )
}
export function Medal({ no, className = 'w-36' }: { no: number; className?: string }) {
  return (
    <motion.svg viewBox="0 0 120 140" className={className} role="img" aria-label={`Lencana checkpoint ${no}`}
      initial={{ scale: 0.2, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }}>
      <path d="M38 78 26 136l20-10 14 10 14-10 20 10-12-58z" fill="#4aa8ff" />
      <circle cx="60" cy="54" r="50" fill="#ff9a3d" /><circle cx="60" cy="54" r="41" fill="#0b1d3f" />
      <circle cx="60" cy="54" r="41" fill="none" stroke="#3df58a" strokeWidth="3" strokeDasharray="5 6" />
      <text x="60" y="64" textAnchor="middle" fill="#fff" fontSize="30" fontWeight="800" fontFamily="Saira Variable">CP{no}</text>
    </motion.svg>
  )
}

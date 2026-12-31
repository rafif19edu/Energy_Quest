import type { CSSProperties, ReactNode } from 'react'

export const LANE = ['', 'var(--color-lane1)', 'var(--color-lane2)', 'var(--color-lane3)', 'var(--color-lane4)']

export function LaneNo({ no, className = 'size-10 text-2xl' }: { no: number; className?: string }) {
  return (
    <span aria-hidden className={`num grid shrink-0 place-items-center rounded-sm font-extrabold text-white ${className}`} style={{ background: LANE[no] }}>{no}</span>
  )
}

export function Runner({ on, color, className = 'size-12', style }: { on?: boolean; color: string; className?: string; style?: CSSProperties }) {
  const limb = { fill: 'none', strokeWidth: 5.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const Leg = ({ back }: { back?: boolean }) => (
    <g className={`thigh ${back ? 'back' : ''}`} stroke={back ? '#9db4dc' : '#f3f7ff'}>
      <path d="M28 38v11" {...limb} /><g className="shin"><path d="M28 49v10.5l4 .5" {...limb} strokeWidth={4.4} /></g>
    </g>
  )
  const Arm = ({ back }: { back?: boolean }) => (
    <g className={`arm ${back ? 'back' : ''}`} stroke={back ? '#9db4dc' : '#f3f7ff'}><path d="M34 23l-2.5 9.5 8 4" {...limb} strokeWidth={4} /></g>
  )
  return (
    <svg viewBox="0 0 64 64" className={`runner ${on ? 'on' : ''} ${className}`} style={style} aria-hidden>
      <g className="body">
        <Leg back /><Arm />
        <path d="M34 22 28 38" stroke={color} strokeWidth="9" strokeLinecap="round" />
        <circle cx="39.5" cy="12" r="5.6" fill="#f3f7ff" />
        <Leg /><Arm back />
      </g>
    </svg>
  )
}

// Satu lorong trek. progress 0 hingga 1; gates ialah label setiap stesen mengikut giliran kumpulan.
export function Lane({ no, progress, running, gates, done, right, tall, className = '' }: {
  no: number; progress: number; running?: boolean; gates: string[]; done: number; right?: ReactNode; tall?: boolean; className?: string
}) {
  return (
    <div className={`lane relative flex items-stretch ${className}`}>
      <span className={`num grid w-10 shrink-0 place-items-center font-extrabold text-white ${tall ? 'text-3xl sm:w-14' : 'text-2xl'}`} style={{ background: LANE[no] }} aria-hidden>{no}</span>
      <div className={`relative flex-1 ${tall ? 'h-20' : 'h-16'}`}>
        <div className="absolute inset-y-0 left-0 opacity-45 transition-[width] duration-700" style={{ width: `${progress * 100}%`, background: LANE[no] }} />
        {gates.map((g, i) => (
          <div key={g} className="absolute inset-y-0 border-r-2 border-dashed border-white/40" style={{ left: 0, width: `${((i + 1) / gates.length) * 100}%` }}>
            <span className={`num absolute right-1.5 top-0.5 text-sm font-semibold ${i < done ? 'text-neon' : 'text-ink'}`}>{g}{i < done ? ' ✓' : ''}</span>
          </div>
        ))}
        <Runner on={running} color={LANE[no]} className={`absolute bottom-0 ${tall ? 'size-14' : 'size-11'} transition-[left] duration-700`}
          style={{ left: `clamp(0px, calc(${progress * 100}% - ${tall ? 56 : 44}px), 100%)` }} />
      </div>
      {right}
    </div>
  )
}
export const routeOf = (start: number) => [0, 1, 2, 3].map((i) => ((start - 1 + i) % 4) + 1)

// Bunyi dijana dengan Web Audio API: tiada fail audio dan tiada lesen.
let ctx: AudioContext | null = null
let on = localStorage.getItem('eq_bunyi') !== 'mati'
const subs = new Set<() => void>()

export const soundOn = () => on
export function toggleSound() {
  on = !on
  localStorage.setItem('eq_bunyi', on ? 'hidup' : 'mati')
  subs.forEach((f) => f())
  if (on) play('select')
}
export const onSoundChange = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

// Browser hanya membenarkan bunyi selepas pengguna menekan skrin.
const unlock = () => {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}
window.addEventListener('pointerdown', unlock)
window.addEventListener('keydown', unlock)

function tone(freq: number, at: number, len: number, type: OscillatorType = 'sine', vol = 0.18, to?: number) {
  const c = ctx!, t = c.currentTime + at
  const o = c.createOscillator(), g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + len + 0.02)
}
function noise(at: number, len: number, freq: number, vol: number, q = 0.8) {
  const c = ctx!, t = c.currentTime + at
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = buf
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + len * 0.25)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  s.connect(f).connect(g).connect(c.destination)
  s.start(t)
}

const SOUNDS = {
  whistle: () => { [0, 0.16].forEach((a, i) => { tone(2350, a, i ? 0.3 : 0.1, 'square', 0.05); tone(2480, a, i ? 0.3 : 0.1, 'sine', 0.08) }) },
  scan: () => tone(260, 0, 0.45, 'sawtooth', 0.09, 1300),
  key: () => tone(620, 0, 0.05, 'triangle', 0.12),
  select: () => tone(520, 0, 0.08, 'triangle', 0.16, 700),
  connect: () => { tone(440, 0, 0.08, 'triangle', 0.15); tone(880, 0.07, 0.12, 'triangle', 0.15) },
  word: () => { tone(660, 0, 0.09, 'triangle', 0.15); tone(990, 0.08, 0.16, 'triangle', 0.15) },
  stamp: () => { noise(0, 0.12, 180, 0.7); tone(120, 0, 0.16, 'square', 0.14, 60) },
  correct: () => { tone(784, 0, 0.1, 'sine', 0.2); tone(1175, 0.08, 0.2, 'sine', 0.2) },
  wrong: () => tone(220, 0, 0.26, 'sawtooth', 0.09, 150),
  cheer: () => { noise(0, 0.95, 1100, 0.32, 0.5); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3, 'triangle', 0.15)) },
  rank: () => { tone(587, 0, 0.1, 'triangle', 0.14); tone(880, 0.09, 0.2, 'triangle', 0.14) },
  bell: () => [0, 0.32].forEach((a) => { tone(1568, a, 0.5, 'sine', 0.2); tone(3136, a, 0.25, 'sine', 0.06) }),
  victory: () => {
    ;[[523, 0, 0.18], [523, 0.2, 0.18], [523, 0.4, 0.18], [698, 0.6, 0.55], [880, 1.2, 0.3], [784, 1.5, 0.3], [880, 1.8, 0.3], [1047, 2.1, 1.1]]
      .forEach(([f, a, l]) => { tone(f, a, l, 'triangle', 0.18); tone(f / 2, a, l, 'square', 0.04) })
    noise(2.1, 1.6, 1200, 0.3, 0.5)
  },
}
export function play(name: keyof typeof SOUNDS) {
  if (!on || !ctx || ctx.state !== 'running') return
  SOUNDS[name]()
}

// Bunyi dijana dengan Web Audio API: tiada fail audio dan tiada lesen.
let ctx: AudioContext | null = null
let on = localStorage.getItem('eq_bunyi') !== 'mati'
const subs = new Set<() => void>()

export const soundOn = () => on
export function toggleSound() {
  on = !on
  localStorage.setItem('eq_bunyi', on ? 'hidup' : 'mati')
  subs.forEach((f) => f())
  syncMusic()
  if (on) play('select')
}
export const onSoundChange = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

// Browser hanya membenarkan bunyi selepas pengguna menekan skrin.
const unlock = () => {
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume().then(syncMusic)
  else syncMusic()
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

// --- Muzik "Arked Sukan" semasa menjawab -------------------------------------
const LEVEL = 0.32 // lebih perlahan daripada bunyi butang, kerana 4 telefon bermain serentak
const ROOT = [110, 87.31, 130.81, 98]
const CHORD = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]]
let want = false
let bpm = 126
let timer: ReturnType<typeof setInterval> | undefined
let bus: GainNode | null = null
let hissBuf: AudioBuffer | null = null

export const TEMPO = { crossword: 126, matching: 132, quiz: 138, spoterror: 120 }
// Tempo kuiz ikut situasi atlet: laju untuk usaha singkat, perlahan untuk usaha berpanjangan.
export function tempoFor(text: string) {
  if (/maraton|jarak jauh|berpanjangan|\bjam\b|5000|10 ?000|\bkm\b/i.test(text)) return 104
  if (/pecut|lompat|lontar|angkat berat|\b(60|100) ?m(eter)?\b/i.test(text) && !/rehat/i.test(text)) return 160
  return TEMPO.quiz
}
export const setTempo = (n: number) => { bpm = n }
export function startMusic(n: number) { bpm = n; want = true; syncMusic() }
export function stopMusic() { want = false; syncMusic() }

function note(f: number, t: number, len: number, vol: number, type: OscillatorType, to?: number) {
  const o = ctx!.createOscillator(), g = ctx!.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, len / 4))
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(bus!)
  o.start(t)
  o.stop(t + len + 0.02)
}
function hiss(t: number, len: number, vol: number, freq: number, type: BiquadFilterType) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain()
  s.buffer = hissBuf
  f.type = type; f.frequency.value = freq
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  s.connect(f).connect(g).connect(bus!)
  s.start(t, Math.random() * 0.4)
  s.stop(t + len + 0.02)
}
function beat(i: number, t: number, q: number) {
  const b = i % 16, k = (i >> 4) % 4
  if (b % 4 === 0) { note(140, t, 0.16, 0.5, 'sine', 44); note(320, t, 0.04, 0.14, 'triangle', 160) }
  if (b % 4 === 2) hiss(t, 0.035, 0.14, 8000, 'highpass')
  if (b === 4 || b === 12) hiss(t, 0.12, 0.25, 1700, 'bandpass')
  if (b % 2 === 0) note(ROOT[k] * (b % 4 === 2 ? 2 : 1), t, q * 1.5, 0.13, 'square')
  note(CHORD[k][i % 3] * ([0, 1, 2, 1][(i >> 2) % 4] > 1 ? 4 : 2), t, q * 0.9, 0.045, 'square')
}
// Mula atau henti mengikut skrin, butang bunyi dan kebenaran browser.
function syncMusic() {
  const should = want && on && ctx?.state === 'running'
  if (should && !timer) {
    const c = ctx!
    if (!hissBuf) {
      hissBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
      const d = hissBuf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    bus = c.createGain()
    bus.gain.setValueAtTime(0, c.currentTime)
    bus.gain.linearRampToValueAtTime(LEVEL, c.currentTime + 0.6)
    bus.connect(c.destination)
    let step = 0, next = c.currentTime + 0.06
    timer = setInterval(() => {
      if (document.hidden) return
      if (next < c.currentTime) next = c.currentTime + 0.05
      while (next < c.currentTime + 0.3) { const q = 60 / bpm / 4; beat(step, next, q); next += q; step = (step + 1) % 64 }
    }, 90)
  } else if (!should && timer) {
    clearInterval(timer)
    timer = undefined
    const g = bus!
    g.gain.cancelScheduledValues(ctx!.currentTime)
    g.gain.setTargetAtTime(0, ctx!.currentTime, 0.06)
    setTimeout(() => g.disconnect(), 500)
  }
}
// Untuk ujian dalam browser sahaja.
if (import.meta.env.DEV) Object.assign(window, { eqMusic: () => ({ playing: !!timer, bpm, bus, ctx }) })

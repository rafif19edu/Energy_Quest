// Penjana susunan silang kata. Digunakan oleh Game Creator dan skrip seed.
export type Entry = { id: string; r: number; c: number; dir: 'across' | 'down'; len: number; num: number }
export type Layout = { rows: number; cols: number; entries: Entry[] }
type Word = { id: string; answer: string }
type Placed = { id: string; word: string; r: number; c: number; down: boolean }

export const cleanWord = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '')

const key = (r: number, c: number) => `${r},${c}`

function fits(grid: Map<string, string>, word: string, r: number, c: number, down: boolean) {
  const at = (i: number) => (down ? key(r + i, c) : key(r, c + i))
  if (grid.has(at(-1)) || grid.has(at(word.length))) return -1
  let crosses = 0
  for (let i = 0; i < word.length; i++) {
    const cell = grid.get(at(i))
    if (cell) {
      if (cell !== word[i]) return -1
      crosses++
    } else {
      const [a, b] = down ? [key(r + i, c - 1), key(r + i, c + 1)] : [key(r - 1, c + i), key(r + 1, c + i)]
      if (grid.has(a) || grid.has(b)) return -1
    }
  }
  return crosses === word.length ? -1 : crosses
}

function attempt(words: { id: string; word: string }[]) {
  const grid = new Map<string, string>()
  const placed: Placed[] = []
  const put = (p: Placed) => {
    placed.push(p)
    for (let i = 0; i < p.word.length; i++) grid.set(p.down ? key(p.r + i, p.c) : key(p.r, p.c + i), p.word[i])
  }
  put({ ...words[0], r: 0, c: 0, down: false })
  let waiting = words.slice(1)
  let moved = true
  while (waiting.length && moved) {
    moved = false
    for (const w of [...waiting]) {
      let best: (Placed & { cost: number }) | null = null
      for (const p of placed)
        for (let i = 0; i < p.word.length; i++)
          for (let j = 0; j < w.word.length; j++) {
            if (p.word[i] !== w.word[j]) continue
            const down = !p.down
            const r = p.down ? p.r + i : p.r - j
            const c = p.down ? p.c - j : p.c + i
            const crosses = fits(grid, w.word, r, c, down)
            if (crosses < 1) continue
            const cost = Math.abs(r) + Math.abs(c) - crosses * 6
            if (!best || cost < best.cost) best = { ...w, r, c, down, cost }
          }
      if (best) {
        put(best)
        waiting = waiting.filter((x) => x.id !== w.id)
        moved = true
      }
    }
  }
  const loose = waiting.length
  // Perkataan tanpa huruf sepunya diletakkan di baris sendiri di bawah.
  for (const w of waiting) {
    const maxR = Math.max(...[...grid.keys()].map((k) => +k.split(',')[0]))
    const minC = Math.min(...[...grid.keys()].map((k) => +k.split(',')[1]))
    put({ ...w, r: maxR + 2, c: minC, down: false })
  }
  const rs = [...grid.keys()].map((k) => +k.split(',')[0])
  const cs = [...grid.keys()].map((k) => +k.split(',')[1])
  const [r0, c0] = [Math.min(...rs), Math.min(...cs)]
  return { placed, loose, r0, c0, rows: Math.max(...rs) - r0 + 1, cols: Math.max(...cs) - c0 + 1 }
}

export function buildCrossword(input: Word[]): Layout {
  const words = input.map((w) => ({ id: w.id, word: cleanWord(w.answer) })).filter((w) => w.word)
  if (!words.length) return { rows: 0, cols: 0, entries: [] }
  let best: ReturnType<typeof attempt> | null = null
  const cost = (a: ReturnType<typeof attempt>) => a.loose * 1000 + a.cols * 3 + a.rows + Math.max(0, a.cols - 12) * 20
  for (let n = 0; n < 120; n++) {
    const order = n === 0 ? [...words].sort((a, b) => b.word.length - a.word.length) : [...words].sort(() => Math.random() - 0.5)
    const a = attempt(order)
    if (!best || cost(a) < cost(best)) best = a
  }
  const b = best!
  const nums = new Map<string, number>()
  const entries = b.placed
    .map((p) => ({ id: p.id, r: p.r - b.r0, c: p.c - b.c0, dir: p.down ? ('down' as const) : ('across' as const), len: p.word.length, num: 0 }))
    .sort((x, y) => x.r - y.r || x.c - y.c)
  for (const e of entries) {
    const k = key(e.r, e.c)
    if (!nums.has(k)) nums.set(k, nums.size + 1)
    e.num = nums.get(k)!
  }
  return { rows: b.rows, cols: b.cols, entries }
}

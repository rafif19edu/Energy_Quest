import type { Answers, Content, CrosswordContent, GameType, MatchingContent, PubCrossword, PubSpot, QuizContent, SpotContent } from '../lib/types.ts'

// Silang kata menyimpan huruf mengikut petak; tukar kepada perkataan sebelum dihantar.
export function toAnswers(type: GameType, content: unknown, state: Answers): Answers {
  if (type !== 'crossword') return state
  const { layout } = content as PubCrossword
  return Object.fromEntries(layout.entries.map((e) => [e.id, cellsOf(e).map((k) => state[k] ?? ' ').join('').trimEnd()]))
}
export const cellsOf = (e: { r: number; c: number; dir: string; len: number }) =>
  Array.from({ length: e.len }, (_, i) => (e.dir === 'down' ? `${e.r + i},${e.c}` : `${e.r},${e.c + i}`))

export function countAnswered(type: GameType, content: unknown, state: Answers) {
  if (type === 'crossword') return (content as PubCrossword).layout.entries.filter((e) => cellsOf(e).every((k) => state[k])).length
  if (type === 'spoterror') {
    const c = content as PubSpot
    return (c.locked?.length ?? 0) + Object.keys(c.corrections ?? {}).filter((k) => state[k]).length
  }
  return Object.values(state).filter(Boolean).length
}

const mix = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)
// Untuk pratonton guru sahaja. Telefon murid menerima kandungan yang ditapis oleh server.
export function previewContent(type: GameType, c: Content): unknown {
  if (type === 'crossword') { const x = c as CrosswordContent; return { layout: x.layout, clues: Object.fromEntries(x.words.map((w) => [w.id, w.clue])) } }
  if (type === 'matching') { const x = c as MatchingContent; return { lefts: x.pairs.map((p) => ({ id: p.id, text: p.left })), rights: mix(x.pairs.map((p) => p.right)) } }
  if (type === 'quiz') return { questions: (c as QuizContent).questions.map((q) => ({ id: q.id, scenario: q.scenario, q: q.q, options: mix(q.options) })) }
  const s = (c as SpotContent).statements
  return { count: s.filter((x) => x.wrong).length, statements: s.map(({ id, text, image, image_alt }) => ({ id, text, image, image_alt })), locked: null, corrections: null }
}
export function previewLock(c: SpotContent, sel: string[]): Pick<PubSpot, 'locked' | 'corrections'> {
  return { locked: sel, corrections: Object.fromEntries(c.statements.filter((s) => s.wrong && sel.includes(s.id)).map((s) => [s.id, mix(s.corrections ?? [])])) }
}

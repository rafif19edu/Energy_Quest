import type { Answers, GameType, PubCrossword, PubMatching, PubQuiz, PubSpot } from '../lib/types.ts'
import { Crossword } from './Crossword.tsx'
import { Matching } from './Matching.tsx'
import { Quiz } from './Quiz.tsx'
import { SpotError } from './SpotError.tsx'

export function GameBoard({ type, content, ...p }: { type: GameType; content: unknown; state: Answers; set: (a: Answers) => void; onLock: (sel: string[]) => Promise<void> }) {
  if (type === 'crossword') return <Crossword content={content as PubCrossword} {...p} />
  if (type === 'matching') return <Matching content={content as PubMatching} {...p} />
  if (type === 'quiz') return <Quiz content={content as PubQuiz} {...p} />
  return <SpotError content={content as PubSpot} {...p} />
}

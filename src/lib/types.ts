import type { Layout } from './crossword.ts'

export type GameType = 'crossword' | 'matching' | 'quiz' | 'spoterror'
export const TYPE_NAME: Record<GameType, string> = {
  crossword: 'Crossword Puzzle', matching: 'Matching Game', quiz: 'Scenario-Based Quick Quiz', spoterror: 'Spot the Error',
}

// Kandungan penuh (guru sahaja)
export type CrosswordContent = { words: { id: string; answer: string; clue: string }[]; layout: Layout }
export type MatchingContent = { pairs: { id: string; left: string; right: string }[] }
export type QuizContent = { questions: { id: string; scenario: string; q: string; options: string[]; answer: number; explain: string }[] }
export type Statement = { id: string; text: string; image: string | null; image_alt: string | null; wrong: boolean; corrections?: string[]; answer?: number; explain?: string }
export type SpotContent = { statements: Statement[] }
export type Content = CrosswordContent | MatchingContent | QuizContent | SpotContent

// Kandungan tanpa jawapan (telefon)
export type PubCrossword = { layout: Layout; clues: Record<string, string> }
export type PubMatching = { lefts: { id: string; text: string }[]; rights: string[] }
export type PubQuiz = { questions: { id: string; scenario: string | null; q: string; options: string[] }[] }
export type PubSpot = { count: number; statements: { id: string; text: string; image: string | null; image_alt: string | null }[]; locked: string[] | null; corrections: Record<string, string[]> | null }

export type Answers = Record<string, string>

export type Home = {
  group: { id: string; no: number; name: string; class_name: string; members: string[] }
  session: { id: string; started_at: string; require_scan: boolean; enforce_rotation: boolean } | null
  last_session: string | null
  next_no: number | null
  score: number; max: number; duration: number; done: number; rank: number | null; help: boolean | null
  checkpoints: {
    id: string; no: number; title: string; focus: string; instructions: string; opened: boolean
    status: 'belum' | 'sedang' | 'selesai'
    game: { id: string; type: GameType; title: string; instructions: string; items: number; points: number; sample: boolean }
    attempt: { id: string; score: number; max: number; duration: number } | null
  }[]
}
export type ResultItem = { id: string; label: string; given: string | null; answer: string; explain?: string | null; correct: boolean; part?: 'cari' | 'betulkan' | 'silap' }
export type Result = {
  id: string; game_id: string; type: GameType; title: string; checkpoint_no: number; checkpoint_title: string
  score: number; max: number; correct: number; total: number; duration: number; late: boolean
  submitted_at: string; answers_hidden: boolean; results: ResultItem[] | null
  done?: number; rank?: number | null; next_no?: number | null
}
export type Started = {
  attempt_id: string; submitted: boolean; elapsed: number; checkpoint: { no: number; title: string }
  game: { id: string; type: GameType; title: string; instructions: string; points: number; items: number; sample: boolean }
  content: unknown
}
export type GameRow = {
  id: string; type: GameType; title: string; instructions: string; bloom: string; points: number; content: Content
  status: 'draft' | 'published'; sample: boolean; items: number; checkpoint_no: number | null; locked: boolean
}
export type Checkpoint = { id: string; no: number; title: string; focus: string; instructions: string; game_id: string | null; qr_token: string }
export type ClassData = {
  id: string; name: string
  groups: { id: string; no: number; name: string; code: string; start_checkpoint: number }[]
  students: { id: string; name: string; group_id: string | null }[]
}
export type LiveAttempt = { id: string; game_id: string; started_at: string; submitted_at: string | null; score: number; max: number; correct: number; total: number; duration: number | null; late: boolean }
export type LiveGroup = {
  id: string; no: number; name: string; code: string; members: number; joined: boolean; online: boolean; idle: boolean
  current_game_id: string | null; answered: number; help_at: string | null; score: number; max: number; duration: number
  done: number; rank: number | null; next_no: number | null; attempts: LiveAttempt[]
}
export type QuestionStat = { label: string; part: string | null; answer: string; game: string; no: number; correct: number; total: number }
export type Live = {
  session: { id: string; class_name: string; started_at: string; ended_at: string | null; require_scan: boolean; enforce_rotation: boolean; show_answers: string }
  now: string; students: number; present: number
  checkpoints: { id: string; no: number; title: string; game_id: string; game: string; items: number }[]
  groups: LiveGroup[]; questions: QuestionStat[]
}

// Ujian logik server terhadap kriteria penerimaan dalam docs/PRD.md, Bahagian 12.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { openDb, callRpc, DEMO_TEACHER } from '../scripts/local-db.ts'

type Any = any // eslint-disable-line
let db: Awaited<ReturnType<typeof openDb>>
const guru = (fn: string, a: Any = {}) => callRpc(db, fn, a, DEMO_TEACHER) as Promise<Any>
const murid = (fn: string, a: Any = {}) => callRpc(db, fn, a) as Promise<Any>
let kelas: Any, cps: Any[], games: Any[], S: string
const tok: string[] = []

const mula = (opt: Any = {}) => guru('t_start_session', { p_class: kelas.id, p_absent: [], p_require_scan: true, p_enforce_rotation: false, p_show_answers: 'after_submit', ...opt })
const login = async (i: number) => (tok[i] = (await murid('g_login', { p_code: kelas.groups[i].code })).token)

// Jawapan penuh atau separuh betul, dibina daripada kandungan guru.
function jawab(type: string, c: Any, betul = Infinity) {
  const ok = (i: number) => i < betul
  if (type === 'crossword') return Object.fromEntries(c.words.map((w: Any, i: number) => [w.id, ok(i) ? w.answer.toLowerCase() : 'X']))
  if (type === 'matching') return Object.fromEntries(c.pairs.map((p: Any, i: number) => [p.id, ok(i) ? p.right : 'X']))
  if (type === 'quiz') return Object.fromEntries(c.questions.map((q: Any, i: number) => [q.id, ok(i) ? q.options[q.answer] : 'X']))
  return Object.fromEntries(c.statements.filter((s: Any) => s.wrong).map((s: Any, i: number) => [s.id, ok(i) ? s.corrections[s.answer] : 'X']))
}
async function main(i: number, no: number, betul = Infinity) {
  const cp = cps[no - 1], g = games.find((x) => x.id === cp.game_id)
  await murid('g_scan', { p_token: tok[i], p_qr: cp.qr_token })
  const st = await murid('g_start', { p_token: tok[i], p_game: g.id })
  if (g.type === 'spoterror') {
    await murid('g_lock_errors', { p_token: tok[i], p_attempt: st.attempt_id, p_selected: g.content.statements.filter((s: Any) => s.wrong).map((s: Any) => s.id) })
  }
  return murid('g_submit', { p_token: tok[i], p_attempt: st.attempt_id, p_answers: jawab(g.type, g.content, betul) })
}

before(async () => {
  db = await openDb()
  const o = await guru('t_overview')
  kelas = await guru('t_class', { p_class: o.classes[0].id })
  cps = await guru('t_checkpoints')
  games = await guru('t_games')
  S = await mula()
  for (let i = 0; i < 4; i++) await login(i)
})

test('data contoh: 3 kelas, 4 kumpulan, 28 murid, kod tanpa aksara keliru', async () => {
  assert.equal((await guru('t_overview')).classes.length, 3)
  assert.equal(kelas.groups.length, 4)
  assert.equal(kelas.students.length, 28)
  for (const g of kelas.groups) assert.match(g.code, /^[A-HJKMNP-Z2-9]{6}$/)
})

test('AC-01, AC-02: kumpulan 3 bermula di CP3, kemudian CP4, CP1, CP2', async () => {
  const h = await murid('g_home', { p_token: tok[2] })
  assert.equal(h.group.name, 'Kumpulan 3')
  const jejak = [h.next_no]
  for (let n = 0; n < 3; n++) jejak.push((await main(2, jejak.at(-1))).next_no)
  assert.deepEqual(jejak, [3, 4, 1, 2])
  assert.equal((await main(2, 2)).next_no, null)
})

test('kod salah ditolak, huruf kecil diterima', async () => {
  assert.equal((await murid('g_login', { p_code: 'SALAH0' })).ok, false)
  assert.equal((await murid('g_login', { p_code: ' ' + kelas.groups[0].code.toLowerCase() })).ok, true)
  await login(0)
})

test('FR-05: login pada telefon kedua melog keluar telefon pertama', async () => {
  const lama = tok[1]
  await login(1)
  await assert.rejects(murid('g_home', { p_token: lama }), /TOKEN_TIDAK_SAH/)
})

test('QR wajib sebelum mula', async () => {
  await assert.rejects(murid('g_start', { p_token: tok[0], p_game: cps[0].game_id }), /Scan QR/)
})

test('AC-10: tiada jawapan dalam kandungan yang dihantar', async () => {
  for (const cp of cps) {
    await murid('g_scan', { p_token: tok[0], p_qr: cp.qr_token })
    const st = await murid('g_start', { p_token: tok[0], p_game: cp.game_id })
    const teks = JSON.stringify(st.content)
    assert.doesNotMatch(teks, /"(answer|explain|wrong|pairs|words)"/)
    const g = games.find((x) => x.id === cp.game_id)
    if (g.type === 'crossword') for (const w of g.content.words) assert.ok(!teks.includes(`"${w.answer}"`))
    if (g.type === 'spoterror') {
      assert.equal(st.content.count, 2)
      assert.equal(st.content.corrections, null)
      assert.ok(!teks.includes('hanya memerlukan laktat'))
    }
    // susunan sama selepas refresh
    assert.deepEqual((await murid('g_start', { p_token: tok[0], p_game: cp.game_id })).content, st.content)
  }
})

test('AC-20, AC-21: Spot the Error mengehadkan dan mengunci pilihan', async () => {
  const g = games.find((x) => x.type === 'spoterror')
  const st = await murid('g_start', { p_token: tok[0], p_game: g.id })
  const kunci = (sel: string[]) => murid('g_lock_errors', { p_token: tok[0], p_attempt: st.attempt_id, p_selected: sel })
  await assert.rejects(kunci(['s1', 's2', 's3']), /melebihi/)
  await assert.rejects(murid('g_submit', { p_token: tok[0], p_attempt: st.attempt_id, p_answers: {} }), /Sahkan/)
  const a = await kunci(['s1', 's3'])
  assert.deepEqual(Object.keys(a.corrections), ['s3'])
  assert.deepEqual((await kunci(['s3', 's5'])).locked.sort(), ['s1', 's3'])
  const r = await murid('g_submit', { p_token: tok[0], p_attempt: st.attempt_id, p_answers: { s3: g.content.statements[2].corrections[0], s5: g.content.statements[4].corrections[0] } })
  assert.equal(r.score, 20) // jumpa s3 dan betulkan s3; s5 tidak dikira
  assert.equal(r.max, 40)
})

test('AC-04, AC-05: hantar dua kali tidak mengubah markah', async () => {
  const g = games.find((x) => x.type === 'quiz')
  const st = await murid('g_start', { p_token: tok[0], p_game: g.id })
  const kirim = (n: number) => murid('g_submit', { p_token: tok[0], p_attempt: st.attempt_id, p_answers: jawab('quiz', g.content, n) })
  assert.equal((await kirim(2)).score, 20)
  assert.equal((await kirim(5)).score, 20)
  const lagi = await murid('g_start', { p_token: tok[0], p_game: g.id })
  assert.equal(lagi.submitted, true)
  assert.equal(lagi.content, null)
})

test('jawapan rosak tidak menjatuhkan server', async () => {
  const g = games.find((x) => x.type === 'crossword')
  const st = await murid('g_start', { p_token: tok[0], p_game: g.id })
  assert.equal((await murid('g_submit', { p_token: tok[0], p_attempt: st.attempt_id, p_answers: ['x', 1] })).score, 0)
})

test('AC-08: markah sama, masa lebih pendek di atas', async () => {
  for (const i of [1, 3]) for (const n of [1, 2, 3, 4]) await main(i, n)
  await db.query(`update attempts set duration_sec = 100 where session_id = $1`, [S])
  await db.query(`update attempts set duration_sec = 90 where session_id = $1 and group_id = $2 and game_id = $3`, [S, kelas.groups[3].id, cps[0].game_id])
  const live = await guru('t_live', { p_session: S })
  const r = Object.fromEntries(live.groups.map((g: Any) => [g.no, g.rank]))
  assert.equal(r[4], 1)
  assert.equal(r[2], 2)
  assert.equal(r[3], 2)
  assert.equal(r[1], 4)
})

test('AC-09: guru reset satu game, game lain kekal', async () => {
  const before = (await guru('t_live', { p_session: S })).groups[0]
  const a = before.attempts.find((x: Any) => x.game_id === cps[2].game_id)
  await guru('t_reset_attempt', { p_attempt: a.id })
  const r = await main(0, 3)
  assert.equal(r.score, 50)
  assert.equal((await guru('t_live', { p_session: S })).groups[0].attempts.length, before.attempts.length)
})

test('BR-12, AC-13: satu sesi aktif, game dan checkpoint dikunci', async () => {
  await assert.rejects(mula(), /masih berjalan/)
  const g = games[0]
  await assert.rejects(guru('t_save_game', { p_id: g.id, p_type: g.type, p_title: 'X', p_instructions: '', p_bloom: 'C1', p_points: 10, p_content: g.content, p_status: 'published' }), /sedang digunakan/)
  await assert.rejects(guru('t_save_checkpoint', { p_id: cps[0].id, p_title: 'A', p_focus: '', p_instructions: '', p_game: cps[1].game_id }), /semasa sesi/)
})

test('AC-11, AC-12: akses tanpa kebenaran ditolak', async () => {
  const lain = '00000000-0000-4000-8000-0000000000ff'
  await assert.rejects(callRpc(db, 't_games', {}), /permission denied/)
  await assert.rejects(callRpc(db, 't_games', {}, lain), /bukan akaun guru/)
  for (const role of ['anon', 'authenticated'])
    for (const t of ['groups', 'games', 'students', 'attempts', 'group_tokens', 'teachers', 'checkpoints']) {
      const hasil = await db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [role === 'anon' ? '' : lain])
        await tx.exec(`set local role ${role}`)
        try { return (await tx.query(`select * from public.${t}`)).rows.length } catch (e) { await tx.rollback(); return String(e).includes('permission denied') ? 0 : -1 }
      })
      assert.equal(hasil, 0, `${role} boleh baca ${t}`)
    }
  for (const f of [`_new_code()`, `add_teacher('a')`, `_ranking('${S}')`])
    await assert.rejects(db.transaction(async (tx) => { await tx.exec('set local role anon'); await tx.query(`select public.${f}`) }), /permission denied/)
})

test('kumpulan lain tidak boleh hantar atau lihat cubaan orang', async () => {
  const live = await guru('t_live', { p_session: S })
  const milik2 = live.groups[1].attempts[0].id
  await assert.rejects(murid('g_review', { p_token: tok[0], p_attempt: milik2 }), /CUBAAN_TIADA/)
  await assert.rejects(murid('g_submit', { p_token: tok[0], p_attempt: milik2, p_answers: {} }), /CUBAAN_TIADA/)
})

test('AC-14 dan laporan: semua siap, statistik soalan dan kehadiran betul', async () => {
  await main(0, 2)
  const live = await guru('t_live', { p_session: S })
  assert.equal(live.groups.reduce((n: number, g: Any) => n + g.done, 0), 16)
  await guru('t_end_session', { p_session: S })
  const r = await guru('t_report', { p_class: kelas.id, p_session: S })
  assert.equal(r.attempts.length, 16)
  assert.equal(r.attendance.length, 28)
  assert.equal(r.questions.length, 6 + 5 + 5 + 4)
  assert.ok(r.questions.every((q: Any) => q.total === 4))
  const h = await murid('g_home', { p_token: tok[0] })
  assert.equal(h.session, null)
  assert.equal(h.last_session, S)
  assert.equal((await murid('g_history', { p_token: tok[0] })).length, 1)
})

test('BR-16: sesi baru membenarkan main semula; giliran wajib, jawapan tangguh, kehadiran', async () => {
  const id = await mula({ p_enforce_rotation: true, p_show_answers: 'after_session', p_absent: [kelas.students[0].id] })
  await assert.rejects(murid('g_scan', { p_token: tok[1], p_qr: cps[3].qr_token }), /Giliran kumpulan anda sekarang ialah CP2/)
  const r = await main(1, 2)
  assert.equal(r.results, null)
  assert.equal(r.answers_hidden, true)
  const live = await guru('t_live', { p_session: id })
  assert.equal(live.present, 27)
  // AC-06: jawapan tertangguh diterima selepas sesi tamat dan ditanda lewat
  await murid('g_scan', { p_token: tok[0], p_qr: cps[0].qr_token })
  const st = await murid('g_start', { p_token: tok[0], p_game: cps[0].game_id })
  await db.query(`update attempts set started_at = now() - interval '20 minutes' where id = $1`, [st.attempt_id])
  await guru('t_end_session', { p_session: id })
  const lewat = await murid('g_submit', { p_token: tok[0], p_attempt: st.attempt_id, p_answers: jawab('crossword', games.find((g) => g.type === 'crossword').content), p_duration: 300, p_queued: true })
  assert.equal(lewat.score, 60)
  assert.equal(lewat.duration, 300)
  assert.equal(lewat.late, true)
  assert.ok((await murid('g_review', { p_token: tok[1], p_attempt: r.id })).results.length)
})

test('pengurusan murid, kod dan game', async () => {
  assert.equal(await guru('t_add_students', { p_class: kelas.id, p_names: ['Ali', '  ', "Nur 'Ain"] }), 2)
  await guru('t_shuffle_groups', { p_class: kelas.id })
  const k = await guru('t_class', { p_class: kelas.id })
  const n = k.groups.map((g: Any) => k.students.filter((s: Any) => s.group_id === g.id).length)
  assert.ok(Math.max(...n) - Math.min(...n) <= 1)
  const baru = await guru('t_regen_code', { p_group: k.groups[0].id })
  assert.equal((await murid('g_login', { p_code: k.groups[0].code })).ok, false)
  assert.equal((await murid('g_login', { p_code: baru })).ok, true)
  assert.equal(await guru('t_delete_game', { p_id: cps[0].game_id }), 'archived')
  await assert.rejects(mula(), /CP1/)
})

test('had cubaan kod salah mengikut IP', async () => {
  for (let i = 0; i < 100; i++) await callRpc(db, 'g_login', { p_code: 'ZZZZZZ' }, undefined, '9.9.9.9')
  assert.match(((await callRpc(db, 'g_login', { p_code: kelas.groups[1].code }, undefined, '9.9.9.9')) as Any).message, /Terlalu banyak/)
  assert.equal(((await callRpc(db, 'g_login', { p_code: kelas.groups[1].code }, undefined, '8.8.8.8')) as Any).ok, true)
})

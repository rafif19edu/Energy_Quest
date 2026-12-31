// Ujian penuh dalam browser: 1 guru dan 4 telefon. Jalankan "EQ_DEMO_DB=memory npm run dev" dahulu, kemudian "npm run test:e2e".
import assert from 'node:assert/strict'
import { chromium, type Page } from 'playwright-core'

const URL = process.env.EQ_URL ?? 'http://localhost:5173'
const SHOTS = process.env.EQ_SHOTS
type Any = any
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const errors: string[] = []
const watch = (p: Page, n: string) => { p.on('pageerror', (e) => errors.push(`${n}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET/.test(m.text())) errors.push(`${n}: ${m.text()}`) }) }
const shot = (p: Page, n: string, full = false) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: full }) : null)
const api = async (fn: string, a = {}) => (await fetch(`${URL}/api/rpc/t_${fn}`, { method: 'POST', headers: { 'x-demo-guru': '1' }, body: JSON.stringify(a) })).json() as Promise<Any>
const ok = (s: string) => console.log('ok  ' + s)

const guru = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
watch(guru, 'guru')
await guru.goto(`${URL}/guru`)
await guru.getByRole('button', { name: 'Masuk sebagai guru demo' }).click()
await guru.getByRole('heading', { name: 'Kelas A' }).waitFor()
await shot(guru, 'g1-dashboard', true)

const cls = (await api('overview')).classes[0]
const kelas = await api('class', { p_class: cls.id })
const cps: Any[] = await api('checkpoints')
const games: Any[] = await api('games')
const gameOf = (no: number) => games.find((g) => g.id === cps[no - 1].game_id)

// Telefon masuk sebelum sesi bermula
const fon: { p: Page; ctx: Any; no: number }[] = []
for (const g of kelas.groups) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const p = await ctx.newPage()
  watch(p, `fon${g.no}`)
  await p.goto(URL)
  if (g.no === 1) { await p.getByLabel('Masukkan kod kumpulan').fill('ABC234'); await p.getByRole('button', { name: 'Masuk arena' }).click(); await p.getByText('Kod ini tidak dijumpai').waitFor(); await shot(p, 'm1-masuk') }
  await p.getByLabel('Masukkan kod kumpulan').fill(g.code.toLowerCase())
  await p.getByRole('button', { name: 'Masuk arena' }).click()
  await p.getByText('Di garisan mula').waitFor()
  fon.push({ p, ctx, no: g.no })
}
ok('4 kumpulan masuk dengan kod dan menunggu')

await guru.getByRole('button', { name: 'Mula sesi' }).first().click()
await guru.getByRole('button', { name: 'Murid 01', exact: true }).click()
await shot(guru, 'g2-mula')
await guru.getByRole('dialog').getByRole('button', { name: 'Mula sesi' }).click()
await guru.getByRole('heading', { name: 'Ranking' }).waitFor()
for (const f of fon) await f.p.getByRole('heading', { name: `Pergi ke CP${f.no}` }).waitFor({ timeout: 9000 })
ok('AC-02 setiap kumpulan nampak stesen pertama yang betul')
await shot(fon[2].p, 'm2-arena', true)

async function isi(p: Page, no: number, salah: number) {
  const g = gameOf(no)
  if (g.type === 'crossword') {
    const e = g.content.layout.entries
    for (let i = 0; i < e.length; i++) {
      const w = g.content.words.find((x: Any) => x.id === e[i].id).answer
      // pergi ke sel pertama setiap perkataan melalui klu
      while (!(await p.getByText(g.content.words.find((x: Any) => x.id === e[i].id).clue).isVisible())) await p.getByLabel('Klu seterusnya').click()
      await p.getByLabel(`Petak baris ${e[i].r + 1} lajur ${e[i].c + 1}`).click()
      if (!(await p.getByText(g.content.words.find((x: Any) => x.id === e[i].id).clue).isVisible())) await p.getByLabel(`Petak baris ${e[i].r + 1} lajur ${e[i].c + 1}`).click()
      for (const ch of i < salah ? 'Z'.repeat(w.length) : w) await p.keyboard.press(ch)
    }
  } else if (g.type === 'matching') {
    const list = g.content.pairs
    for (let i = 0; i < list.length; i++) {
      const j = i < salah ? (i + 1) % Math.max(2, salah) : i
      await p.getByRole('button', { name: list[i].left }).first().click()
      await p.locator('[data-r]', { hasText: list[j].right }).click()
    }
  } else if (g.type === 'quiz') {
    for (let n = 0; n < g.content.questions.length; n++) {
      const teks = await p.locator('main h2').first().textContent()
      const sc = await p.locator('.lane p').first().textContent()
      const q = g.content.questions.find((x: Any) => x.q === teks && x.scenario === sc)
      await p.getByRole('radio', { name: q.options[n < salah ? (q.answer + 1) % q.options.length : q.answer], exact: true }).click()
      if (n < g.content.questions.length - 1) { await p.getByRole('button', { name: 'Soalan seterusnya' }).click(); await p.waitForTimeout(380) }
    }
  } else {
    const st = g.content.statements
    const pilih = st.filter((s: Any) => s.wrong).map((s: Any, i: number) => (i < salah ? st.filter((x: Any) => !x.wrong)[i] : s))
    for (const s of pilih) await p.getByRole('button', { name: s.text }).click()
    // pilihan ketiga ditolak
    await p.getByRole('button', { name: st.find((s: Any) => !pilih.includes(s)).text }).click()
    await p.getByText('Anda hanya boleh memilih 2 kenyataan').waitFor()
    await p.getByRole('button', { name: 'Sahkan pilihan' }).click()
    await p.getByRole('dialog').getByRole('button', { name: 'Sahkan pilihan' }).click()
    await p.getByText('kesalahan dijumpai.').waitFor()
    for (const s of pilih.filter((x: Any) => x.wrong)) await p.getByRole('radio', { name: s.corrections[s.answer] }).click()
  }
}
async function misi(f: (typeof fon)[number], no: number, salah: number, pic?: string) {
  const { p } = f
  await p.getByRole('button', { name: 'Scan QR di stesen' }).click()
  await p.getByLabel('Kod stesen').fill(cps[no - 1].qr_token)
  await p.getByRole('button', { name: 'Buka', exact: true }).click()
  await p.getByRole('button', { name: 'Mula game' }).waitFor()
  if (pic) await shot(p, pic + '-taklimat')
  await p.getByRole('button', { name: 'Mula game' }).click()
  await p.getByLabel('Masa berjalan').waitFor()
  await isi(p, no, salah)
  await p.waitForTimeout(400)
  if (pic) await shot(p, pic + '-main', true)
}
const hantar = async (p: Page) => { await p.getByRole('button', { name: 'Hantar jawapan' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Hantar jawapan' }).click() }

// Pusingan 1: setiap kumpulan di stesen berbeza, serentak
await Promise.all(fon.map((f) => misi(f, f.no, f.no === 1 ? 1 : 0, `m3-cp${f.no}`)))
ok('4 game berbeza dimainkan serentak')
await fon[1].p.reload()
await fon[1].p.getByText('5 daripada 5 dijawab').waitFor()
ok('AC-07 jawapan muncul semula selepas refresh')

// Kumpulan 4 putus internet sebelum hantar
await fon[3].ctx.setOffline(true)
await hantar(fon[3].p)
await fon[3].p.getByText('Menunggu internet').waitFor()
await shot(fon[3].p, 'm4-luar-talian')
await fon[3].ctx.setOffline(false)
await fon[3].p.getByText('Checkpoint 4 selesai').waitFor({ timeout: 15000 })
ok('AC-06 jawapan sampai sendiri selepas internet kembali')

const t0 = Date.now()
await hantar(fon[0].p)
await guru.getByText('Kumpulan 1 siap CP1').first().waitFor({ timeout: 5000 })
ok(`AC-03 Live Dashboard dikemas kini dalam ${Date.now() - t0} ms`)
await fon[0].p.getByText('Checkpoint 1 selesai').waitFor({ timeout: 10000 })
await shot(fon[0].p, 'm5-keputusan', true)
for (const i of [1, 2]) { await hantar(fon[i].p); await fon[i].p.getByText('selesai').first().waitFor({ timeout: 10000 }) }
await fon[2].p.getByRole('button', { name: 'Teruskan ke CP4' }).click()
await fon[2].p.getByRole('button', { name: 'Minta bantuan' }).click()
await guru.getByText('Kumpulan 3 minta bantuan').waitFor({ timeout: 5000 })
await guru.waitForTimeout(900)
await shot(guru, 'g3-live', true)
await guru.getByRole('button', { name: 'Selesai', exact: true }).click()
ok('Minta bantuan sampai kepada guru')

// Buka semula game yang telah dihantar
await fon[0].p.goto(`${URL}/main/${gameOf(1).id}`)
await fon[0].p.getByRole('button', { name: 'Kembali' }).waitFor()
assert.equal(await fon[0].p.getByRole('button', { name: 'Hantar jawapan' }).count(), 0)
ok('AC-04 game yang dihantar tidak boleh dijawab semula')
await fon[0].p.goto(`${URL}/arena`)
await fon[1].p.getByRole('button', { name: 'Teruskan ke CP3' }).click()
await fon[3].p.getByRole('button', { name: 'Teruskan ke CP1' }).click()

// Guru reset CP2 Kumpulan 2, kemudian semua kumpulan menghabiskan baki
await guru.getByRole('row', { name: /Kumpulan 2/ }).getByRole('button', { name: 'Reset' }).click()
await guru.getByRole('dialog').getByRole('button', { name: 'Reset game' }).click()
await guru.getByText('Game telah direset.').waitFor()
await fon[1].p.getByRole('button', { name: 'Buka misi' }).waitFor({ timeout: 9000 })
await fon[1].p.getByRole('button', { name: 'Buka misi' }).click()
await fon[1].p.getByRole('button', { name: 'Mula game' }).click()
await isi(fon[1].p, 2, 2)
await hantar(fon[1].p)
await fon[1].p.getByRole('button', { name: 'Teruskan ke CP3' }).click({ timeout: 10000 })
ok('AC-09 reset oleh guru, kumpulan menjawab semula')
await Promise.all(fon.map(async (f) => {
  for (let k = 1; k < 4; k++) {
    const no = ((f.no - 1 + k) % 4) + 1
    await misi(f, no, (f.no + k) % 3 === 0 ? 1 : 0)
    await hantar(f.p)
    await f.p.getByRole('button', { name: k < 3 ? /Teruskan ke CP/ : 'Lihat keputusan kumpulan' }).click({ timeout: 15000 })
  }
  await f.p.getByText('Semua checkpoint selesai').waitFor()
}))
await shot(fon[0].p, 'm6-siap', true)
await guru.getByText('16 daripada 16').waitFor({ timeout: 6000 })
ok('AC-14 semua 16 misi selesai, Completion Rate 100%')
await guru.getByRole('button', { name: 'Tamat sesi' }).click()
await guru.getByRole('dialog').getByRole('button', { name: 'Tamat sesi' }).click()
await guru.getByRole('heading', { name: 'Keputusan Kelas A' }).waitFor()
await guru.waitForTimeout(2600)
await shot(guru, 'g4-podium')
await guru.getByRole('button', { name: 'Tutup podium' }).click()
await fon[0].p.getByText('Sesi telah tamat').waitFor({ timeout: 9000 })
await fon[0].p.getByRole('link', { name: 'Lihat rekod kumpulan' }).click()
await fon[0].p.getByText('Tempat ke-').waitFor()
await shot(fon[0].p, 'm7-rekod')
ok('Podium, keputusan akhir dan rekod kumpulan')

await guru.goto(`${URL}/guru/laporan?kelas=${cls.id}`)
await guru.getByRole('heading', { name: 'Soalan yang sukar' }).waitFor()
await guru.waitForTimeout(1800)
await shot(guru, 'g5-laporan', true)
const dl = guru.waitForEvent('download')
await guru.getByRole('button', { name: 'Muat turun CSV' }).click()
const { readFileSync } = await import('node:fs')
const csv = readFileSync(await (await dl).path(), 'utf8').trim().split('\r\n')
assert.equal(csv.length, 29)
assert.ok(csv.some((l) => l.includes('"Murid 01","Tidak"')))
ok('AC-15 CSV: 28 murid, murid tidak hadir ditanda')

for (const [path, n] of [['murid', 'g6-murid'], ['checkpoint', 'g7-checkpoint'], ['game', 'g8-game'], [`game/${gameOf(4).id}`, 'g9-editor'], ['cetak/qr', 'g10-qr'], [`cetak/kod/${cls.id}`, 'g11-kad']]) {
  await guru.goto(`${URL}/guru/${path}`)
  await guru.waitForTimeout(700)
  await shot(guru, n, true)
}
await guru.goto(`${URL}/guru/game/baru?jenis=matching`)
await guru.getByRole('button', { name: 'Terbitkan' }).click()
await guru.getByText('Betulkan perkara ini dahulu').waitFor()
await guru.getByLabel('Tajuk').fill('Ujian padanan')
for (let i = 1; i <= 4; i++) { await guru.getByLabel(`Kiri ${i}`).fill(`K${i}`); await guru.getByLabel(`Kanan ${i}`).fill(`N${i}`) }
await guru.getByRole('button', { name: 'Pratonton' }).click()
await guru.getByRole('dialog').getByText('Tekan satu item').waitFor()
await guru.getByRole('button', { name: 'Tutup pratonton' }).click()
await guru.getByRole('button', { name: 'Terbitkan' }).click()
await guru.getByText('Ujian padanan').waitFor()
ok('Game Creator: semakan, pratonton dan terbit')
await browser.close()
assert.deepEqual([...new Set(errors)], [], 'Ralat dalam konsol browser')
ok('Tiada ralat dalam konsol browser')

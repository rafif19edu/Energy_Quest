// Menjana supabase/seed.sql: 3 kelas, 12 kumpulan, 84 murid contoh dan 4 game contoh.
import { writeFileSync } from 'node:fs'
import { buildCrossword } from '../src/lib/crossword.ts'

const words = [
  ['ATP', 'Apakah sumber tenaga segera yang digunakan oleh otot?'],
  ['FOSFAT', 'ATP mempunyai tiga kumpulan ini'],
  ['LAKTAT', 'Bahan yang terhasil daripada piruvat semasa glikolisis anaerobik'],
  ['OKSIGEN', 'Gas yang diperlukan oleh sistem aerobik'],
  ['MITOKONDRIA', 'Tempat utama penghasilan ATP secara aerobik'],
  ['GLIKOGEN', 'Bentuk simpanan karbohidrat dalam otot'],
].map(([answer, clue], i) => ({ id: `w${i + 1}`, answer, clue }))

const games = [
  {
    no: 1, type: 'crossword', title: 'Teka silang kata ATP', bloom: 'C1',
    instructions: 'Baca klu, kemudian isi istilah yang betul dalam petak.',
    cp: ['ATP Detective', 'Mengingat istilah dan konsep penghasilan tenaga', 'Cari istilah penting tentang tenaga. Bincang dengan ahli kumpulan sebelum mengisi jawapan.'],
    content: { words, layout: buildCrossword(words) },
  },
  {
    no: 2, type: 'matching', title: 'Padankan sistem tenaga', bloom: 'C2',
    instructions: 'Tekan satu item di kiri, kemudian tekan pasangannya di kanan.',
    cp: ['Energy Match', 'Memahami hubungan antara sistem tenaga dengan aktiviti sukan', 'Padankan setiap sistem atau bahan dengan ciri atau aktiviti yang sesuai.'],
    content: {
      pairs: [
        ['Sistem ATP-PC', 'Lari pecut 100 m'],
        ['Glikolisis anaerobik', 'Larian 400 m'],
        ['Sistem aerobik', 'Larian jarak jauh'],
        ['Fosfokreatin', 'Membantu membentuk semula ATP dengan cepat'],
        ['Oksigen', 'Diperlukan untuk penghasilan tenaga secara aerobik'],
      ].map(([left, right], i) => ({ id: `p${i + 1}`, left, right })),
    },
  },
  {
    no: 3, type: 'quiz', title: 'Kuiz situasi atlet', bloom: 'C3',
    instructions: 'Baca situasi atlet, kemudian pilih jawapan yang paling tepat.',
    cp: ['Athlete Scenario', 'Mengaplikasikan pengetahuan dalam situasi atlet sebenar', 'Bayangkan anda jurulatih. Kenal pasti sistem tenaga yang digunakan oleh atlet.'],
    content: {
      questions: [
        ['Seorang atlet melakukan larian pecut 100 meter.', 'Sistem tenaga manakah yang paling dominan pada permulaan aktiviti tersebut?', ['Sistem ATP-PC', 'Glikolisis anaerobik', 'Sistem aerobik'], 'Aktiviti singkat dan sangat intensif bergantung pada ATP dan fosfokreatin yang tersimpan dalam otot.'],
        ['Seorang pelari maraton mengekalkan kelajuan sederhana selama dua jam.', 'Sistem manakah yang paling dominan?', ['Sistem aerobik', 'Sistem ATP-PC', 'Glikolisis anaerobik'], 'Aktiviti berpanjangan memerlukan bekalan ATP berterusan daripada sistem aerobik.'],
        ['Seorang atlet berlari 400 meter pada intensiti tinggi selama kira-kira 50 saat.', 'Sistem manakah yang banyak menyumbang tenaga?', ['Glikolisis anaerobik', 'Sistem ATP-PC sahaja', 'Sistem aerobik sahaja'], 'Simpanan fosfokreatin cepat berkurang, jadi glikolisis anaerobik menyumbang banyak ATP. Sistem lain tetap berfungsi serentak.'],
        ['Seorang penjaga gol melompat sekali untuk menyelamatkan bola.', 'Sistem manakah yang paling dominan?', ['Sistem ATP-PC', 'Glikolisis anaerobik', 'Sistem aerobik'], 'Satu lompatan mengambil masa sangat singkat dan memerlukan tenaga segera.'],
        ['Seorang atlet berehat beberapa minit selepas pecutan.', 'Apakah yang berlaku kepada simpanan fosfokreatin dalam otot?', ['Dibentuk semula secara beransur', 'Terus berkurang', 'Bertukar menjadi laktat'], 'Semasa rehat, ATP daripada sistem aerobik digunakan untuk membentuk semula fosfokreatin.'],
      ].map(([scenario, q, options, explain], i) => ({ id: `q${i + 1}`, scenario, q, options, answer: 0, explain })),
    },
  },
  {
    no: 4, type: 'spoterror', title: 'Misi cari kesalahan', bloom: 'C2/C3',
    instructions: 'Pilih kenyataan yang salah, sahkan pilihan, kemudian pilih pembetulan yang tepat.',
    cp: ['Energy Inspector', 'Mengesan dan membetulkan fakta yang salah tentang sistem tenaga', 'Anda ialah Energy Inspector. Periksa setiap kenyataan dengan teliti sebelum mengesahkan pilihan.'],
    content: {
      statements: [
        { id: 's1', text: 'ATP merupakan sumber tenaga segera untuk pengecutan otot.', wrong: false },
        { id: 's2', text: 'Sistem ATP-PC membekalkan tenaga untuk aktiviti berintensiti tinggi dalam tempoh singkat.', wrong: false },
        { id: 's3', text: 'Sistem aerobik tidak memerlukan oksigen untuk menghasilkan tenaga.', wrong: true, answer: 0,
          corrections: ['Sistem aerobik memerlukan oksigen untuk menghasilkan tenaga.', 'Sistem aerobik hanya memerlukan laktat.', 'Sistem aerobik hanya berfungsi semasa rehat.'],
          explain: 'Aerobik bermaksud dengan oksigen.' },
        { id: 's4', text: 'Sistem aerobik penting dalam aktiviti berpanjangan.', wrong: false },
        { id: 's5', text: 'Glikolisis anaerobik menghasilkan lebih banyak ATP bagi setiap glukosa berbanding sistem aerobik.', wrong: true, answer: 0,
          corrections: ['Glikolisis anaerobik menghasilkan lebih sedikit ATP bagi setiap glukosa berbanding sistem aerobik.', 'Kedua-duanya menghasilkan jumlah ATP yang sama.', 'Glikolisis anaerobik tidak menghasilkan ATP.'],
          explain: 'Sistem aerobik menguraikan glukosa dengan lengkap, jadi hasil ATP jauh lebih banyak.' },
      ].map((s) => ({ image: null, image_alt: null, ...s })),
    },
  },
]

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
let sql = `-- Data contoh. Dijana oleh "npm run seed". Jalankan sekali selepas schema.sql.
-- Soalan ini untuk ujian sahaja dan perlu disemak oleh guru Sains Sukan.

insert into public.classes (name, sort) values ('Kelas A', 1), ('Kelas B', 2), ('Kelas C', 3);

insert into public.groups (class_id, no, name, code, start_checkpoint)
select c.id, n, 'Kumpulan ' || n, public._new_code(), n
from public.classes c cross join generate_series(1, 4) n;

insert into public.students (class_id, group_id, name)
select g.class_id, g.id, 'Murid ' || lpad(((g.no - 1) * 7 + i)::text, 2, '0')
from public.groups g cross join generate_series(1, 7) i;
`
for (const g of games) {
  sql += `
with g as (
  insert into public.games (type, title, instructions, bloom, content, status, sample)
  values (${q(g.type)}, ${q(g.title)}, ${q(g.instructions)}, ${q(g.bloom)}, ${q(JSON.stringify(g.content))}::jsonb, 'published', true)
  returning id)
insert into public.checkpoints (no, title, focus, instructions, game_id, qr_token)
select ${g.no}, ${g.cp.map(q).join(', ')}, g.id, public._new_code() from g;
`
}
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql)
console.log('supabase/seed.sql siap. Grid silang kata:', games[0].content.layout!.rows, 'x', games[0].content.layout!.cols)

# Energy Quest

Sistem pembelajaran Sains Sukan bagi topik Penghasilan Tenaga. Satu kelas dibahagikan kepada 4 kumpulan yang berkongsi satu telefon setiap kumpulan, bergilir di 4 checkpoint, scan QR dan menyelesaikan satu game di setiap stesen. Guru memantau markah dan ranking secara live.

Keperluan penuh ada dalam [docs/PRD.md](docs/PRD.md).

| Checkpoint | Game |
|---|---|
| CP1: ATP Detective | Crossword Puzzle |
| CP2: Energy Match | Matching Game |
| CP3: Athlete Scenario | Scenario-Based Quick Quiz |
| CP4: Energy Inspector | Spot the Error |

> Soalan yang disertakan ialah **contoh untuk ujian** dan perlu disemak oleh guru Sains Sukan.

## Cuba pada komputer (tanpa Supabase)

Perlu [Node.js](https://nodejs.org) 22.18 atau lebih baru.

```
npm install
npm run dev
```

Buka `http://localhost:5173/guru`, kemudian tekan **Masuk sebagai guru demo**. Data disimpan dalam folder `.demo-db`. Padam folder itu untuk bermula semula.

Untuk mencuba dengan telefon, sambungkan telefon ke WiFi yang sama dan buka alamat **Network** yang dipaparkan dalam terminal. Kamera dalam website memerlukan HTTPS, jadi dalam mod demo guna app kamera telefon atau taip kod stesen.

Mod demo tidak mempunyai password guru. Jangan gunakannya untuk data murid sebenar.

## Deploy

### 1. Supabase

1. Cipta projek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, tampal semua isi `supabase/schema.sql`, dan tekan **Run**.
3. Ulang untuk `supabase/seed.sql`. Jalankan setiap fail **sekali sahaja**.
4. Buka **Authentication > Users**, cipta pengguna untuk guru dengan email dan password.
5. Dalam **SQL Editor**, jalankan arahan ini dengan email guru:
   ```sql
   select public.add_teacher('email-guru@contoh.com');
   ```
6. Dalam tetapan **Authentication**, matikan pendaftaran pengguna baru.
7. Salin **Project URL** dan kunci **publishable** (atau **anon**) daripada tetapan API.

Jangan sekali-kali guna kunci `secret` atau `service_role` dalam website ini.

### 2. Cloudflare Workers

1. Dalam **Workers & Pages**, cipta Worker bernama `energy-quest` dan sambungkan repositori GitHub ini. Nama ini mesti sama dengan `name` dalam `wrangler.jsonc`.
2. Dalam **Settings > Build**, tetapkan:
   - Production branch: `develop`
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. Di halaman yang sama, tambah **Build variables and secrets**. Jangan letak di Variables & Secrets biasa, kerana nilai itu tidak dibaca semasa website dibina.
   - `VITE_SUPABASE_URL`: Project URL
   - `VITE_SUPABASE_KEY`: kunci publishable atau anon
4. Deploy. Jika nilai ini diubah kemudian, deploy semula.

Untuk menyambungkan komputer sendiri ke Supabase, salin `.env.example` kepada `.env.local` dan isi nilai yang sama.

### 3. Sebelum kelas

1. Tampal nama murid sebenar dalam halaman **Murid** dan padam murid contoh.
2. Semak soalan dalam **Game Creator**, kemudian terbitkan semula.
3. Cetak QR dari halaman **Checkpoint**, dan kad kod dari halaman **Murid**. Cetak **selepas** deploy, kerana QR mengandungi alamat website.
4. Buka sistem sehari sebelum kelas. Projek Supabase percuma dijeda selepas seminggu tanpa aktiviti.
5. Cuba satu sesi penuh dengan 4 telefon.

### Backup

Pelan percuma Supabase tiada backup automatik. Jalankan ini setiap minggu dan simpan fail di tempat persendirian, kerana ia mengandungi nama murid:

```
npx supabase db dump --db-url "SAMBUNGAN_DATABASE" --data-only -f backup.sql
```

## Ujian

```
npm test            # logik server: markah, ranking, kunci, akses
npm run build       # semakan jenis dan bina website
```

Ujian penuh dalam browser memerlukan Google Chrome dan pangkalan data yang baru. Jalankan `npm run dev` dengan `EQ_DEMO_DB=memory`, kemudian dalam terminal lain:

```
npm run test:e2e
```

Tetapkan `CHROME_PATH` jika Chrome berada di lokasi lain.

## Struktur

| Lokasi | Isi |
|---|---|
| `supabase/schema.sql` | Jadual, keselamatan dan semua logik server |
| `supabase/seed.sql` | Data contoh, dijana oleh `npm run seed` |
| `src/student` | Portal kumpulan |
| `src/teacher` | Halaman guru |
| `src/games` | 4 game |
| `src/lib` | Sambungan server, simpanan luar talian, bunyi |
| `scripts/local-db.ts` | Database tempatan untuk mod demo dan ujian |

Markah dikira di server. Jawapan betul tidak dihantar ke telefon sebelum game dihantar.

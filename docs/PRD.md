# PRD: Energy Quest

**Smart Sports Science Learning System**

| | |
|---|---|
| Versi | 1.6 |
| Tarikh | 31 Disember 2026 |
| Disediakan oleh | Rafif |
| Client | Seorang guru Sains Sukan, 3 kelas |
| Sasaran siap | Malam 31 Disember 2026, dengan soalan dummy |
| Rujukan | ENERGY QUEST, Rumusan Ringkas (PDF client) |

Label sumber dalam dokumen ini:

- **[PDF]**: tertulis dalam PDF client
- **[Client]**: jawapan client atau Rafif
- **[Cadangan]**: dipersetujui Rafif, belum disahkan client

---

## 1. Ringkasan

Energy Quest ialah website pembelajaran topik **Penghasilan Tenaga** dalam Sains Sukan. Setiap kelas dibahagikan kepada 4 kumpulan. Setiap kumpulan berkongsi satu telefon, bergerak ke 4 checkpoint, scan QR dan menyelesaikan satu game di setiap checkpoint. Guru memantau markah, kemajuan dan ranking secara live dari satu skrin.

### 1.1 Masalah

- Topik Penghasilan Tenaga perlu disampaikan dengan cara yang lebih menarik.
- Guru sukar melihat kumpulan mana yang tertinggal semasa aktiviti berjalan.
- Markah dan masa perlu direkodkan supaya guru boleh menilai penguasaan.

### 1.2 Matlamat [PDF]

1. Menyampaikan konsep penghasilan tenaga melalui aktiviti digital.
2. Meningkatkan penglibatan murid melalui misi dan permainan.
3. Membolehkan guru memantau kemajuan dan keputusan dari satu paparan.
4. Merekod pencapaian untuk membantu guru melihat penguasaan pembelajaran.

### 1.3 Ukuran kejayaan

| Ukuran | Sasaran |
|---|---|
| Kumpulan boleh masuk dan mula game pertama | Bawah 1 minit |
| Live Dashboard dikemas kini selepas jawapan dihantar | Bawah 3 saat |
| Markah hilang akibat internet terputus | 0 |
| Kos bulanan | RM0 |

---

## 2. Pengguna

| Pengguna | Bilangan | Peranti | Keperluan utama |
|---|---|---|---|
| Guru | 1 | Laptop, projektor | Sediakan game, mulakan sesi, pantau, semak laporan |
| Kumpulan murid | 12 (3 kelas × 4 kumpulan) | 1 telefon setiap kumpulan | Masuk dengan kod, main game, semak markah |

Setiap kelas ada lebih kurang 28 murid, iaitu kira-kira 7 murid setiap kumpulan. **[Client]**

---

## 3. Peraturan bisnes

| ID | Peraturan | Sumber |
|---|---|---|
| BR-01 | Sistem ada satu akaun guru dan 3 kelas. | [Client] |
| BR-02 | Setiap kelas ada tepat 4 kumpulan, kerana ada 4 checkpoint. | [Client] |
| BR-03 | Satu kumpulan berkongsi satu telefon dan masuk dengan satu **kod kumpulan**. Tiada email, PIN atau password. | [Client] |
| BR-04 | Kumpulan 1 mula di CP1, Kumpulan 2 di CP2, Kumpulan 3 di CP3 dan Kumpulan 4 di CP4. Selepas CP4, kumpulan pergi ke CP1. | [Client], [Cadangan] |
| BR-05 | Kumpulan terus bergerak ke stesen seterusnya apabila siap, tanpa menunggu kumpulan lain. | [Client] |
| BR-06 | Semua game tiada had masa, termasuk Spot the Error. Tempoh tetap direkodkan. | [Client] |
| BR-07 | Game tidak boleh diulang. Selepas dihantar, markah muktamad. | [Client] |
| BR-08 | Hanya guru boleh reset satu game untuk satu kumpulan, contohnya jika telefon bermasalah. Markah lama dibuang dan kumpulan menjawab semula. | [Client] |
| BR-09 | Kumpulan dengan markah tertinggi menang. Jika seri, kumpulan dengan jumlah masa lebih pendek menang. | [Client] |
| BR-10 | Semua ahli yang hadir menerima markah kumpulan. Laporan menyenaraikan nama ahli di bawah kumpulan. | [Client] |
| BR-11 | Setiap checkpoint ada tepat satu game. Checkpoint selesai apabila game itu dihantar. Tiada markah lulus minimum. | [Client] |
| BR-12 | Game hanya boleh dimainkan semasa sesi aktif. Hanya satu sesi boleh aktif pada satu masa. | [Cadangan] |
| BR-13 | Game yang telah diterbitkan dikunci daripada diedit semasa ada sesi aktif. | [Cadangan] |
| BR-14 | Markah dikira di server. Jawapan betul tidak dihantar ke telefon sebelum game dihantar. | [Cadangan] |
| BR-15 | Data murid terhad kepada nama, kelas dan kumpulan. Tiada nombor IC, telefon atau email. | [Cadangan] |
| BR-16 | Kelas yang sama boleh menjalankan aktiviti sekali lagi pada hari lain sebagai sesi berasingan. Larangan mengulang game (BR-07) terpakai dalam sesi yang sama sahaja. | [Client] |

### 3.1 Jadual giliran

| Pusingan | Kumpulan 1 | Kumpulan 2 | Kumpulan 3 | Kumpulan 4 |
|---|---|---|---|---|
| 1 | CP1 | CP2 | CP3 | CP4 |
| 2 | CP2 | CP3 | CP4 | CP1 |
| 3 | CP3 | CP4 | CP1 | CP2 |
| 4 | CP4 | CP1 | CP2 | CP3 |

Kumpulan bergerak mengikut kelajuan sendiri, jadi dua kumpulan mungkin berada di stesen yang sama. Ini dibenarkan, kerana game dimainkan pada telefon masing-masing.

### 3.2 Kiraan markah dan masa

- Markah game = bilangan jawapan betul × markah setiap item. Nilai asal ialah 10.
- Markah kumpulan = jumlah markah semua game dalam sesi.
- Peratus = markah ÷ markah penuh × 100.
- Masa game = masa server menerima jawapan − masa game dibuka. Jika jawapan dihantar lewat kerana internet terputus, gunakan masa siap yang direkod telefon.
- Masa checkpoint = masa game di checkpoint itu.
- Masa keseluruhan = jumlah masa semua checkpoint. Masa berjalan antara stesen tidak dikira.

---

## 4. Skop

### 4.1 Dalam skop

- 7 modul dalam PDF
- 4 jenis game: Crossword Puzzle, Matching Game, Scenario-Based Quick Quiz dan Spot the Error
- 4 checkpoint dengan QR Code, satu game setiap checkpoint
- Live Dashboard, ranking dan amaran
- Laporan, graf dan muat turun CSV
- Animasi interaktif dan kesan bunyi pada portal murid, 4 game dan Live Dashboard
- Soalan dummy untuk semua game

### 4.2 Luar skop

- Ramai guru, ramai sekolah atau modul admin
- Pendaftaran akaun terbuka
- App Android atau iOS
- Mod offline penuh
- Markah berasingan bagi setiap murid
- Had masa game
- Word Search, Flip the Card, Arrange It, True or False dan Spin the Wheel. Lima jenis ini ada dalam PDF tetapi tidak digunakan dalam susunan baru client
- Grafik 3D dan video

---

## 5. Aliran pengguna

### 5.1 Sebelum kelas

1. Guru log masuk.
2. Guru menampal senarai nama murid bagi setiap kelas.
3. Guru membahagikan murid kepada 4 kumpulan, secara rawak atau manual.
4. Guru menyemak game dan menerbitkannya ke checkpoint.
5. Guru mencetak 4 QR checkpoint dan kad kod kumpulan.

### 5.2 Semasa kelas

1. Guru memilih kelas, menanda murid yang tidak hadir dan menekan **Mula sesi**.
2. Setiap kumpulan membuka website dan memasukkan kod kumpulan.
3. Telefon menunjukkan stesen pertama kumpulan itu.
4. Kumpulan pergi ke stesen dan scan QR.
5. Kumpulan menyelesaikan game, kemudian melihat markah dan jawapan.
6. Telefon menunjukkan stesen seterusnya. Langkah 4 hingga 6 diulang sehingga 4 checkpoint selesai.
7. Guru memantau Live Dashboard sepanjang aktiviti.
8. Guru menekan **Tamat sesi**. Ranking akhir dipaparkan.

### 5.3 Selepas kelas

1. Guru membuka laporan sesi, melihat graf dan soalan sukar, serta memuat turun CSV.
2. Kumpulan boleh masuk semula dengan kod untuk melihat markah dan rekod mereka.

---

## 6. Keperluan fungsi

Keutamaan: **P0** mesti ada untuk satu sesi berjalan. **P1** diperlukan untuk lengkap ikut PDF.

### 6.1 Login

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-01 | Guru log masuk dengan email dan password melalui Supabase Auth. | P0 |
| FR-02 | Hanya pengguna dalam jadual `teachers` boleh membuka halaman guru. | P0 |
| FR-03 | Kumpulan masuk dengan kod 6 aksara. Huruf besar dan kecil diterima. Kod tidak mengandungi `0`, `O`, `1`, `I` atau `L`. | P0 |
| FR-04 | Kumpulan kekal masuk selepas refresh atau browser ditutup. | P0 |
| FR-05 | Jika kod digunakan pada telefon baru, telefon lama dilog keluar. Kemajuan bersambung pada telefon baru. | P1 |
| FR-06 | Cubaan kod yang salah dihadkan untuk setiap alamat IP. Had mesti cukup longgar untuk satu sekolah yang berkongsi WiFi. | P1 |

### 6.2 Teacher Dashboard [PDF]

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-10 | Papar 3 kelas dengan bilangan murid, purata markah dan kemajuan CP1 hingga CP4. | P0 |
| FR-11 | Mulakan sesi untuk satu kelas, atau buka sesi yang sedang aktif. | P0 |
| FR-12 | Pautan ke semua modul lain. | P0 |

### 6.3 Student Management [PDF]

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-20 | Tambah ramai murid dengan menampal senarai nama, satu nama setiap baris. | P0 |
| FR-21 | Edit nama, tukar kumpulan dan padam murid. | P0 |
| FR-22 | Setiap kelas ada 4 kumpulan yang dijana automatik. Nama kumpulan boleh ditukar. | P0 |
| FR-23 | Bahagikan murid secara rawak dan seimbang kepada 4 kumpulan. | P0 |
| FR-24 | Papar, cetak dan jana semula kod kumpulan. Kod lama tidak sah serta-merta. | P0 |
| FR-25 | Rekod kehadiran murid bagi setiap sesi. Nilai asal ialah hadir. | P1 |

### 6.4 Checkpoint Manager [PDF]

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-30 | Edit tajuk, fokus pembelajaran dan arahan bagi setiap checkpoint. | P0 |
| FR-31 | Tetapkan satu game bagi setiap checkpoint. Game boleh ditukar dengan game terbitan yang lain apabila tiada sesi aktif. | P0 |
| FR-32 | Jana QR Code yang membuka checkpoint. Alamat QR menggunakan kod rawak, bukan nombor checkpoint. | P0 |
| FR-33 | Cetak QR satu checkpoint setiap halaman A4, bersama kod manual di bawahnya untuk digunakan jika kamera gagal. | P0 |

### 6.5 Game Creator [PDF]

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-40 | Cipta game daripada 4 jenis dengan borang yang sesuai untuk setiap jenis. | P0 |
| FR-41 | Isi tajuk, arahan, soalan, jawapan, markah setiap item dan aras Bloom (C1, C2 atau C3). Aras ialah label dan tidak mengubah markah. | P0 |
| FR-42 | Pratonton game sebelum diterbitkan. | P1 |
| FR-43 | Simpan sebagai draf, terbitkan, salin atau padam. Game yang sudah ada rekod diarkibkan, bukan dipadam. | P0 |
| FR-44 | Sekat simpanan jika kandungan tidak lengkap, dan nyatakan medan yang perlu dibetulkan. | P0 |
| FR-45 | Muat naik gambar pilihan untuk kenyataan dalam Spot the Error. Gambar dikecilkan sebelum disimpan, dan guru mesti mengisi teks penerangan gambar. | P1 |

Medan masa dalam PDF digantikan dengan rekod tempoh, kerana client memilih tiada had masa.

### 6.6 Sesi

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-50 | Mula dan tamat sesi bagi satu kelas. | P0 |
| FR-51 | Pilihan **Wajib scan QR**. Nilai asal: hidup. Jika dimatikan, misi boleh dibuka terus dari portal. | P0 |
| FR-52 | Pilihan **Wajib ikut giliran**. Nilai asal: mati. Jika mati, telefon masih mencadangkan stesen seterusnya. | P1 |
| FR-53 | Pilihan **Papar jawapan**: selepas hantar (nilai asal) atau selepas sesi tamat. | P1 |
| FR-54 | Sesi menyimpan senarai game yang digunakan, supaya rekod lama tidak berubah apabila game diubah kemudian. | P0 |

### 6.7 Student Portal [PDF]

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-60 | Papar nama kumpulan, ahli, stesen seterusnya dan status 4 checkpoint. | P0 |
| FR-61 | Scan QR melalui kamera telefon, butang scan dalam portal, atau kod manual. | P0 |
| FR-62 | Papar arahan checkpoint dan butang mula game. | P0 |
| FR-63 | Papar markah game, jumlah markah dan kedudukan kumpulan selepas checkpoint selesai. | P0 |
| FR-64 | Papar jawapan betul dan penerangan mengikut tetapan sesi. | P0 |
| FR-65 | Butang **Minta bantuan** yang boleh dibatalkan. | P0 |
| FR-66 | Papar rekod sesi lama kumpulan. | P1 |
| FR-67 | Jika tiada sesi aktif, papar mesej menunggu dan masuk secara automatik apabila sesi bermula. | P0 |

### 6.8 Live Dashboard [PDF]

| ID | Ciri PDF | Keperluan | Keutamaan |
|---|---|---|---|
| FR-70 | Live Student Activity | Status setiap kumpulan: belum masuk, aktif, sedang main, tidak aktif | P0 |
| FR-71 | Live Scoreboard | Markah dan peratus setiap kumpulan | P0 |
| FR-72 | Checkpoint Tracker | Status belum mula, sedang berjalan atau selesai bagi CP1 hingga CP4 | P0 |
| FR-73 | Live Ranking | Kedudukan ikut BR-09, dengan animasi apabila kedudukan berubah | P0 |
| FR-74 | Completion Rate | Checkpoint selesai ÷ 16 (4 kumpulan × 4 checkpoint) | P0 |
| FR-75 | Answer Monitoring | Bilangan betul dan salah, serta soalan paling banyak salah | P0 |
| FR-76 | Time Monitoring | Masa setiap checkpoint dan keseluruhan | P0 |
| FR-77 | Alert Notification | Checkpoint selesai, kumpulan minta bantuan, atau tiada aktiviti 3 minit semasa game terbuka | P0 |
| FR-78 | Kad ringkasan | Jumlah murid, kumpulan aktif, purata markah, misi selesai | P0 |
| FR-79 | Reset game | Guru reset satu game untuk satu kumpulan selepas pengesahan | P0 |

### 6.9 Data Analytics & Reports [PDF]

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-80 | Laporan bagi satu sesi atau semua sesi satu kelas. | P1 |
| FR-81 | Markah kumpulan, dengan nama ahli dan kehadiran. | P1 |
| FR-82 | Graf prestasi setiap checkpoint dan graf kemajuan antara sesi. | P1 |
| FR-83 | Senarai soalan sukar mengikut peratus jawapan salah. | P1 |
| FR-84 | Muat turun CSV dengan lajur kelas, sesi, kumpulan, murid, hadir, markah CP1 hingga CP4, jumlah, peratus dan masa. | P1 |
| FR-85 | Halaman laporan boleh dicetak atau disimpan sebagai PDF melalui browser. | P1 |

### 6.10 Bunyi dan animasi interaktif

| ID | Keperluan | Keutamaan |
|---|---|---|
| FR-90 | Setiap tindakan utama dalam 4 game ada maklum balas visual dan bunyi, mengikut jadual dalam 8.3. | P1 |
| FR-91 | Butang bunyi sentiasa kelihatan pada telefon dan Live Dashboard. Nilai asal: hidup. Pilihan disimpan pada peranti. | P1 |
| FR-92 | Keputusan game didedahkan satu demi satu, dengan bunyi betul atau salah dan markah yang naik secara beransur. Boleh dilangkau dengan satu tekanan. | P1 |
| FR-93 | Checkpoint selesai memaparkan lencana dengan animasi dan bunyi kemenangan. Selepas 4 checkpoint, skrin tamat penuh dipaparkan. | P1 |
| FR-94 | Live Dashboard menggerakkan pelari di trek, menukar kedudukan ranking dan memainkan bunyi untuk checkpoint selesai, perubahan tempat pertama dan permintaan bantuan. | P1 |
| FR-95 | Apabila guru menamatkan sesi, Live Dashboard memaparkan podium dengan animasi dan bunyi kemenangan. | P1 |
| FR-96 | Muzik latar **Arked Sukan** dimainkan semasa game dijawab. Tempo ikut situasi: laju untuk pecut dan perlahan untuk maraton, dikesan daripada kata kunci dalam situasi soalan. Muzik dijana dalam kod, dimainkan pada paras perlahan, dan berhenti pada skrin keputusan. | P1 |

---

## 7. Checkpoint dan game

### 7.1 Kandungan checkpoint [Client]

Satu checkpoint, satu game. Susunan mengikut aras Taksonomi Bloom.

| Checkpoint | Game | Aras Bloom | Tujuan |
|---|---|---|---|
| CP1: ATP Detective | Crossword Puzzle (Teka Silang Kata) | Mengingat, C1 | Menguji ingatan murid terhadap istilah dan konsep penghasilan tenaga |
| CP2: Energy Match | Matching Game (Permainan Padanan) | Memahami, C2 | Menguji kefahaman tentang hubungan antara sistem tenaga dengan ciri atau aktiviti sukan |
| CP3: Athlete Scenario | Scenario-Based Quick Quiz (Kuiz Situasi) | Mengaplikasi, C3 | Menguji kebolehan menggunakan pengetahuan dalam situasi dan prestasi atlet sebenar |
| CP4: Energy Inspector | Spot the Error (Misi Cari Kesalahan) | Memahami, C2 dan Mengaplikasi, C3 | Mengesan dan membetulkan fakta yang salah tentang sistem tenaga |

Dalam PDF, setiap checkpoint tertumpu kepada satu sistem tenaga. Dalam susunan baru, setiap game merangkumi semua sistem, jadi nama CP2 hingga CP4 diubah **[Cadangan]**. Guru boleh menukar nama dalam Checkpoint Manager.

Kumpulan bermula di checkpoint berbeza, jadi hanya Kumpulan 1 mengikut turutan C1 hingga C3. Setiap game mesti boleh dijawab tanpa maklumat daripada checkpoint lain.

### 7.2 Spesifikasi game

Semua game mesti boleh dimainkan dengan sentuhan pada skrin selebar 360 px.

| Game | Cara main | Cara markah |
|---|---|---|
| Crossword Puzzle | Baca klu, tekan petak, kemudian taip huruf | Setiap perkataan betul |
| Matching Game | Tekan item kiri, kemudian pasangan di kanan. Boleh ditukar sebelum hantar | Setiap padanan betul |
| Scenario-Based Quick Quiz | Baca situasi atlet, kemudian pilih satu jawapan objektif | Setiap jawapan betul |
| Spot the Error | Pilih kenyataan yang salah, kemudian pilih pembetulan yang tepat | Setiap kesalahan yang dikenal pasti, dan setiap pembetulan betul |

Peraturan bersama:

- Susunan soalan, kenyataan dan pilihan dirawakkan bagi setiap kumpulan.
- Jika ada jawapan kosong, minta pengesahan sebelum menghantar.
- Jawapan disimpan pada telefon setiap kali berubah.

#### Spot the Error: aliran terperinci

Kumpulan berperanan sebagai **Energy Inspector** yang mengesan kesalahan dalam maklumat tentang sistem penghasilan tenaga.

1. Skrin memaparkan 5 kenyataan atau gambar, serta bilangan kesalahan yang perlu dicari, contohnya "Cari 2 kesalahan".
2. Kumpulan menekan kenyataan yang dianggap salah. Bilangan pilihan tidak boleh melebihi bilangan kesalahan. Ini menghalang murid memilih semua kenyataan untuk mendapat markah.
3. Kumpulan menekan **Sahkan pilihan**. Server mengunci pilihan itu.
4. Server memberitahu pilihan yang tepat, dan menghantar 3 pilihan pembetulan bagi setiap kesalahan yang berjaya dikenal pasti.
5. Kumpulan memilih pembetulan, kemudian menekan **Hantar**.

Markah: 10 bagi setiap kesalahan yang dikenal pasti, dan 10 bagi setiap pembetulan betul. Contohnya, 2 kesalahan memberi markah penuh 40. Kesalahan yang tidak dikenal pasti mendapat 0 untuk kedua-dua bahagian.

Pilihan pembetulan tidak boleh dihantar sebelum langkah 3, kerana kewujudannya akan mendedahkan kenyataan yang salah.

### 7.3 Format kandungan (`games.content`)

```jsonc
// crossword: layout dijana semasa guru menyimpan
{ "words": [{ "id": "a1", "answer": "TENAGA", "clue": "..." }],
  "layout": { "rows": 10, "cols": 10,
    "entries": [{ "id": "a1", "r": 0, "c": 2, "dir": "across", "len": 6, "num": 1 }] } }

// matching
{ "pairs": [{ "id": "a1", "left": "...", "right": "..." }] }

// quiz
{ "questions": [{ "id": "a1", "scenario": "...", "q": "...",
    "options": ["...", "..."], "answer": 0, "explain": "..." }] }

// spoterror: tepat 5 kenyataan, sekurang-kurangnya 1 salah dan 1 betul
{ "statements": [
    { "id": "a1", "text": "...", "image": null, "image_alt": null, "wrong": false },
    { "id": "b2", "text": "...", "image": null, "image_alt": null, "wrong": true,
      "corrections": ["...", "...", "..."], "answer": 0, "explain": "..." }] }
```

Sebelum kandungan dihantar ke telefon, server membuang `answer`, `explain`, `wrong`, `corrections`, jawapan crossword dan pasangan betul. Bagi Spot the Error, hanya bilangan kesalahan dihantar. Pilihan jawapan dihantar secara rawak.

---

## 8. Reka bentuk

### 8.1 Tema [PDF]

Futuristic Sport Animation: The Energy Arena.

| Warna | Kegunaan |
|---|---|
| Navy / biru gelap | Latar belakang |
| Biru elektrik | Elemen interaktif |
| Hijau neon | Tenaga, kemajuan, berjaya |
| Oren | Cabaran, pertandingan, amaran |
| Putih | Teks dan maklumat |

### 8.2 Arah visual

- Elemen utama ialah **trek larian 4 lorong**. Setiap lorong mewakili satu kumpulan, dan pelari bergerak ke depan apabila checkpoint selesai.
- Kumpulan sentiasa dikenal pasti dengan **nombor lorong dan nama**, bukan warna sahaja.
- Halaman masuk ada animasi atlet berlari, bola bergerak dan jejak tenaga. Skrin selesai ada animasi kemenangan dan lencana.
- Live Dashboard dan podium beranimasi. Halaman guru yang lain menggunakan animasi minimum supaya data mudah dibaca.

### 8.3 Interaksi, animasi dan bunyi

| Tempat | Animasi | Bunyi |
|---|---|---|
| Masuk dengan kod | Lampu trek menyala, pelari ke garisan mula | Wisel pendek |
| Scan QR berjaya | Pintu stesen terbuka dengan jejak tenaga | Nada tenaga naik |
| Crossword Puzzle | Huruf muncul dalam petak, perkataan lengkap berkilau | Klik huruf |
| Matching Game | Garisan tenaga menyambung dua item | Klik sambung |
| Scenario-Based Quick Quiz | Situasi muncul bersama siluet atlet, kad soalan bertukar | Klik pilih |
| Spot the Error | Kanta pemeriksa bergerak ke kenyataan yang dipilih, kemudian cop "Salah" pada kesalahan yang tepat | Klik pilih, kemudian bunyi cop |
| Pendedahan keputusan | Tanda betul atau salah muncul, markah naik beransur | Nada betul dan nada salah |
| Checkpoint selesai | Lencana dan percikan tenaga | Sorakan pendek |
| Ranking berubah | Baris bertukar tempat, pelari bergerak | Nada pendek pada Live Dashboard |
| Minta bantuan | Kumpulan berkelip oren, maksimum 3 kali | Loceng pada Live Dashboard |
| Sesi tamat | Podium 3 tempat teratas | Muzik kemenangan 3 hingga 5 saat |

Peraturan:

- Bunyi betul atau salah **hanya dimainkan selepas game dihantar**. Jawapan tidak ada pada telefon sebelum itu (BR-14). Pengecualian: Spot the Error, selepas pilihan kesalahan dikunci oleh server.
- Jika guru memilih jawapan dipapar selepas sesi tamat, pendedahan hanya menunjukkan jumlah markah tanpa menandakan jawapan yang salah.
- Setiap bunyi game kurang daripada 1 saat. Muzik latar hanya dimainkan semasa game dijawab (FR-96).
- Animasi tidak boleh melambatkan jawapan. Input kekal aktif semasa animasi.
- Masa animasi keputusan tidak dikira dalam masa game.
- Setiap maklumat yang disampaikan melalui bunyi mesti ada paparan visual juga.
- Jika `prefers-reduced-motion` aktif, gantikan pergerakan besar dengan perubahan warna atau pudar ringkas.

### 8.4 Halaman

| Laluan | Halaman |
|---|---|
| `/` | Masukkan kod kumpulan |
| `/arena` | Student Portal |
| `/cp/:qrToken` | Destinasi QR |
| `/main/:gameId` | Main game |
| `/rekod` | Rekod kumpulan |
| `/guru` | Login guru dan Teacher Dashboard |
| `/guru/live` | Live Dashboard |
| `/guru/game` | Game Creator |
| `/guru/checkpoint` | Checkpoint Manager |
| `/guru/murid` | Student Management |
| `/guru/laporan` | Data Analytics & Reports |

Semua teks antara muka dalam Bahasa Melayu. Nama modul dan jenis game kekal seperti dalam PDF.

---

## 9. Seni bina teknikal

### 9.1 Stack

| Bahagian | Pilihan |
|---|---|
| Frontend | React, TypeScript, Vite, React Router |
| UI | Tailwind CSS dengan komponen sendiri |
| Animasi | Motion, SVG dan CSS |
| Bunyi | Web Audio API. Bunyi dijana dalam kod, tanpa fail audio atau lesen |
| Graf | Recharts |
| QR | `qrcode.react` untuk jana, `jsqr` untuk scan |
| Database, login guru, realtime | Supabase. Gambar Spot the Error dikecilkan dan disimpan bersama kandungan game |
| Logik server | Fungsi Postgres (RPC) dalam Supabase |
| Hosting | Cloudflare Pages |

Logik server menggunakan fungsi Postgres, bukan Edge Functions, supaya semua logik berada dalam satu fail SQL dan lebih mudah dipasang. Login kumpulan menggunakan token sendiri, jadi had anonymous sign-in Supabase tidak terlibat.

### 9.2 Model data

| Jadual | Medan utama |
|---|---|
| `teachers` | `user_id` |
| `classes` | `id`, `name`, `sort` |
| `groups` | `id`, `class_id`, `no` (1 hingga 4), `name`, `code` (unik), `start_checkpoint` |
| `students` | `id`, `class_id`, `group_id`, `name` |
| `checkpoints` | `id`, `no`, `title`, `focus`, `instructions`, `game_id`, `qr_token` (unik) |
| `games` | `id`, `type`, `title`, `instructions`, `bloom`, `points`, `content`, `status` |
| `sessions` | `id`, `class_id`, `started_at`, `ended_at`, `require_scan`, `enforce_rotation`, `show_answers` |
| `session_games` | `session_id`, `checkpoint_id`, `game_id` |
| `session_groups` | `session_id`, `group_id`, `joined_at`, `last_seen`, `last_activity`, `current_game_id`, `answered`, `help_requested_at` |
| `session_attendance` | `session_id`, `student_id`, `group_id`, `present` |
| `checkpoint_visits` | `session_id`, `group_id`, `checkpoint_id`, `scanned_at` |
| `attempts` | `id`, `session_id`, `group_id`, `game_id`, `checkpoint_id`, `started_at`, `selection_locked`, `submitted_at`, `duration_sec`, `score`, `max_score`, `correct`, `total`, `results`, `late` |
| `group_tokens` | `token_hash`, `group_id`, `created_at` |
| `login_failures` | `ip`, `at` |

Kekangan penting:

- `attempts` unik pada (`session_id`, `group_id`, `game_id`). Ini menguatkuasakan BR-07.
- `session_games` unik pada (`session_id`, `checkpoint_id`). Ini menguatkuasakan BR-11.
- Hanya satu baris `sessions` boleh mempunyai `ended_at` kosong. Ini menguatkuasakan BR-12.
- `groups` unik pada (`class_id`, `no`), dengan `no` antara 1 hingga 4.
- `attempts.results` menyimpan teks soalan, jawapan kumpulan dan jawapan betul semasa dihantar.
- `session_attendance.group_id` menyimpan kumpulan murid semasa sesi itu, walaupun murid bertukar kumpulan kemudian.

### 9.3 Fungsi server

**Kumpulan** (setiap fungsi kecuali `g_login` menerima token):

| Fungsi | Tugas |
|---|---|
| `g_login(code)` | Semak kod, batalkan token lama, pulangkan token baru |
| `g_home()` | Sesi, checkpoint, stesen seterusnya, markah, kedudukan |
| `g_scan(qr_token)` | Rekod lawatan checkpoint |
| `g_start(game_id)` | Cipta atau sambung cubaan, pulangkan kandungan tanpa jawapan |
| `g_lock_errors(attempt_id, selected)` | Spot the Error sahaja: kunci pilihan kesalahan, pulangkan pilihan pembetulan |
| `g_submit(attempt_id, answers, duration_sec)` | Kira markah dan muktamadkan |
| `g_ping(game_id, answered)` | Kemas kini aktiviti dan kemajuan |
| `g_help(on)` | Minta atau batal bantuan |
| `g_history()` | Rekod sesi lama |
| `g_review(attempt_id)` | Jawapan betul, jika dibenarkan |

**Guru** (setiap fungsi menyemak jadual `teachers`): urus kelas, kumpulan, murid, checkpoint dan game; mula dan tamat sesi; data live; reset game; selesaikan permintaan bantuan; laporan.

`g_submit` dan `g_lock_errors` mesti selamat dipanggil dua kali. Panggilan kedua memulangkan keputusan yang sama tanpa mengubah pilihan atau markah.

### 9.4 Realtime

- Hanya dashboard guru melanggan Supabase Realtime, pada jadual `attempts` dan `session_groups`.
- Apabila perubahan diterima, dashboard mengambil satu ringkasan sesi, paling kerap sekali setiap 2 saat.
- Jika sambungan realtime terputus, dashboard mengambil data setiap 5 saat.
- Telefon menghantar status setiap 30 saat, dan kemajuan paling kerap sekali setiap 10 saat.

### 9.5 Internet terputus

1. Jawapan disimpan dalam `localStorage` mengikut `attempt_id`.
2. Jika penghantaran gagal, telefon memaparkan "Jawapan disimpan. Menunggu internet."
3. Telefon mencuba semula setiap 10 saat dan apabila internet kembali.
4. Server menerima jawapan bagi game yang dibuka sebelum sesi tamat, sehingga 24 jam selepas itu, dan menandakannya sebagai lewat.
5. Bagi Spot the Error, langkah **Sahkan pilihan** memerlukan internet. Jika terputus, pilihan disimpan dan dihantar semula apabila internet kembali.

### 9.6 Keselamatan

- Row Level Security hidup pada semua jadual.
- Pengguna tanpa login tiada akses terus kepada jadual. Mereka hanya boleh memanggil fungsi `g_*`.
- Pendaftaran akaun baru dimatikan dalam Supabase Auth.
- Token kumpulan disimpan sebagai hash.
- `service_role` atau secret key tidak boleh berada dalam frontend atau Git.
- Markah dan masa daripada telefon tidak dipercayai tanpa semakan. `duration_sec` tidak boleh melebihi masa sebenar sejak game dibuka.

---

## 10. Keperluan bukan fungsi

| Perkara | Keperluan |
|---|---|
| Beban | 4 telefon dan 1 dashboard serentak. Diuji dengan 12 telefon |
| Telefon | Chrome Android dan Safari iOS versi semasa, lebar minimum 360 px |
| Guru | Laptop 1366 px ke atas, dan boleh dibaca pada projektor |
| Kebolehcapaian | Butang sentuh minimum 44 px, kontras teks mengikut WCAG AA, fokus papan kekunci jelas |
| Kamera | Scan QR dalam portal memerlukan HTTPS |
| Bunyi | Browser menyekat bunyi sebelum pengguna menekan skrin. Hidupkan audio pada tekanan pertama, iaitu butang masuk atau **Mula sesi** |
| Animasi | Lancar pada telefon Android kelas pertengahan. Animasikan `transform` dan `opacity` sahaja |
| Backup | Eksport database mingguan ke storan persendirian |

### 10.1 Had pelan percuma

| Servis | Had | Kesan |
|---|---|---|
| Supabase | Database 500 MB, 5 GB egress sebulan | Cukup untuk 3 kelas |
| Supabase | Projek di-pause selepas 1 minggu tanpa aktiviti | Buka sistem sehari sebelum kelas |
| Supabase | Maksimum 2 projek aktif | Semak slot sebelum mula |
| Supabase | Tiada backup automatik | Guna `supabase db dump` |
| Cloudflare Pages | 500 build sebulan | Cukup |

Sumber: [Supabase Pricing](https://supabase.com/pricing), [Supabase Backups](https://supabase.com/docs/guides/platform/backups), [Cloudflare Pages Limits](https://developers.cloudflare.com/pages/platform/limits).

---

## 11. Data dummy

Data ini untuk ujian sahaja. Guru mesti menyemak dan menggantikannya sebelum digunakan untuk pembelajaran.

**Kelas:** Kelas A, Kelas B, Kelas C. Setiap satu ada 28 murid bernama "Murid 01" hingga "Murid 28", 7 orang setiap kumpulan.

**CP1, Crossword Puzzle**

| Jawapan | Klu |
|---|---|
| ATP | Apakah sumber tenaga segera yang digunakan oleh otot? |
| FOSFAT | ATP mempunyai tiga kumpulan ini |
| LAKTAT | Bahan yang terhasil daripada piruvat semasa glikolisis anaerobik |
| OKSIGEN | Gas yang diperlukan oleh sistem aerobik |
| MITOKONDRIA | Tempat utama penghasilan ATP secara aerobik |
| GLIKOGEN | Bentuk simpanan karbohidrat dalam otot |

**CP2, Matching Game**

| Kiri | Kanan |
|---|---|
| Sistem ATP-PC | Lari pecut 100 m |
| Glikolisis anaerobik | Larian 400 m |
| Sistem aerobik | Larian jarak jauh |
| Fosfokreatin | Membantu membentuk semula ATP dengan cepat |
| Oksigen | Diperlukan untuk penghasilan tenaga secara aerobik |

**CP3, Scenario-Based Quick Quiz** (jawapan betul ditebalkan)

1. Seorang atlet melakukan larian pecut 100 meter. Sistem tenaga manakah yang paling dominan pada permulaan aktiviti tersebut? **Sistem ATP-PC** / Glikolisis anaerobik / Sistem aerobik
2. Seorang pelari maraton mengekalkan kelajuan sederhana selama dua jam. Sistem manakah yang paling dominan? **Sistem aerobik** / Sistem ATP-PC / Glikolisis anaerobik
3. Seorang atlet berlari 400 meter pada intensiti tinggi selama kira-kira 50 saat. Sistem manakah yang banyak menyumbang tenaga? **Glikolisis anaerobik** / Sistem ATP-PC sahaja / Sistem aerobik sahaja
4. Seorang penjaga gol melompat sekali untuk menyelamatkan bola. Sistem manakah yang paling dominan? **Sistem ATP-PC** / Glikolisis anaerobik / Sistem aerobik
5. Seorang atlet berehat beberapa minit selepas pecutan. Apakah yang berlaku kepada simpanan fosfokreatin dalam otot? **Dibentuk semula secara beransur** / Terus berkurang / Bertukar menjadi laktat

**CP4, Spot the Error** (Cari 2 kesalahan)

| Kenyataan | Status |
|---|---|
| ATP merupakan sumber tenaga segera untuk pengecutan otot. | Betul |
| Sistem ATP-PC membekalkan tenaga untuk aktiviti berintensiti tinggi dalam tempoh singkat. | Betul |
| Sistem aerobik tidak memerlukan oksigen untuk menghasilkan tenaga. | **Salah** |
| Sistem aerobik penting dalam aktiviti berpanjangan. | Betul |
| Glikolisis anaerobik menghasilkan lebih banyak ATP bagi setiap glukosa berbanding sistem aerobik. | **Salah** |

Pilihan pembetulan (jawapan betul ditebalkan):

- Kenyataan ketiga: **Sistem aerobik memerlukan oksigen untuk menghasilkan tenaga** / Sistem aerobik hanya memerlukan laktat / Sistem aerobik hanya berfungsi semasa rehat
- Kenyataan kelima: **Glikolisis anaerobik menghasilkan lebih sedikit ATP bagi setiap glukosa berbanding sistem aerobik** / Kedua-duanya menghasilkan jumlah ATP yang sama / Glikolisis anaerobik tidak menghasilkan ATP

---

## 12. Kriteria penerimaan

| ID | Senario | Keputusan dijangka |
|---|---|---|
| AC-01 | Kumpulan memasukkan kod yang betul semasa sesi aktif | Portal memaparkan nama kumpulan dan stesen pertama yang betul |
| AC-02 | Kumpulan 3 masuk | Stesen pertama ialah CP3, kemudian CP4, CP1 dan CP2 |
| AC-03 | Kumpulan menghantar game | Markah dipaparkan dan Live Dashboard berubah dalam 3 saat |
| AC-04 | Kumpulan cuba membuka semula game yang telah dihantar | Hanya keputusan dipaparkan. Markah tidak berubah |
| AC-05 | Permintaan hantar yang sama diterima dua kali | Satu rekod sahaja wujud |
| AC-06 | Internet diputuskan sebelum hantar, kemudian disambung | Jawapan sampai ke server tanpa perlu menjawab semula |
| AC-07 | Browser ditutup di tengah game | Jawapan yang disimpan muncul semula apabila dibuka pada telefon sama |
| AC-08 | Dua kumpulan mendapat markah sama | Kumpulan dengan masa lebih pendek berada di atas |
| AC-09 | Guru reset satu game | Kumpulan boleh menjawab game itu sekali lagi. Game lain tidak terjejas |
| AC-10 | Respons `g_start` diperiksa dalam DevTools | Tiada jawapan betul, penerangan, atau tanda kenyataan yang salah |
| AC-11 | Pengguna tanpa login membaca jadual melalui API | Akses ditolak |
| AC-12 | Akaun Supabase yang bukan guru membuka `/guru` | Akses ditolak |
| AC-13 | Guru mengedit game terbitan semasa sesi aktif | Simpanan ditolak dengan sebab yang jelas |
| AC-14 | Semua 4 kumpulan menyelesaikan 4 checkpoint | Completion Rate 100% dan ranking akhir betul |
| AC-15 | Guru memuat turun CSV | Setiap murid ada satu baris dengan markah kumpulannya |
| AC-16 | Kumpulan menekan butang bunyi, kemudian refresh | Bunyi kekal mati pada telefon itu |
| AC-17 | Kumpulan memilih jawapan sebelum hantar atau sebelum pilihan dikunci | Hanya bunyi klik dimainkan. Tiada petunjuk betul atau salah |
| AC-18 | `prefers-reduced-motion` dihidupkan | Semua game masih boleh diselesaikan tanpa pergerakan besar |
| AC-19 | Kedudukan kumpulan berubah semasa sesi | Baris ranking dan pelari bergerak, dan bunyi dimainkan sekali |
| AC-20 | Kumpulan cuba memilih lebih banyak kenyataan daripada bilangan kesalahan | Pilihan tambahan tidak diterima |
| AC-21 | Kumpulan refresh selepas menekan **Sahkan pilihan** | Pilihan kekal terkunci dan tidak boleh ditukar |
| AC-22 | Kumpulan menekan butang bunyi semasa menjawab | Muzik berhenti serta-merta dan jawapan tidak terjejas |

---

## 13. Urutan pembangunan

| Fasa | Kerja | Siap apabila |
|---|---|---|
| 1 | SQL, keselamatan, data dummy, login guru dan kumpulan | AC-01, AC-11, AC-12 lulus |
| 2 | Sesi, portal, giliran, Quick Quiz, markah | Satu kumpulan boleh siapkan satu checkpoint |
| 3 | Live Dashboard, ranking, bantuan, reset | AC-03, AC-08, AC-09 lulus |
| 4 | QR, Matching Game, Spot the Error | CP2 hingga CP4 lengkap, AC-20 dan AC-21 lulus |
| 5 | Crossword Puzzle | CP1 lengkap |
| 6 | Game Creator, Student Management, Checkpoint Manager | Guru boleh urus semuanya tanpa SQL |
| 7 | Laporan, graf, CSV | Semua modul PDF ada |
| 8 | Bunyi, animasi game, lencana, podium | AC-16 hingga AC-19 lulus |
| 9 | Ujian penuh dan deploy | Semua AC lulus dengan 4 telefon sebenar |

Jika masa malam ini tidak cukup, fasa 1 hingga 5 sudah membolehkan satu sesi penuh dijalankan dengan data dummy. Fasa 6 hingga 8 boleh disambung kemudian.

---

## 14. Risiko

| Risiko | Tindakan |
|---|---|
| 7 murid berkongsi satu telefon, dan hanya seorang dua yang menjawab | Tukar pemegang telefon di setiap checkpoint |
| Guru tidak tahu murid mana yang lemah | Client menerima had ini (BR-10). Guru boleh menyoal ahli kumpulan secara lisan selepas checkpoint |
| Kumpulan awal berkongsi jawapan dengan kumpulan lain | Tukar **Papar jawapan** kepada selepas sesi tamat |
| Muzik daripada 4 telefon bertindih dan mengganggu kelas | Muzik pada paras perlahan, dan butang bunyi ada di setiap skrin game. Uji dengan 4 telefon sebelum kelas |
| Soalan dummy digunakan sebagai bahan sebenar | Papar label "Contoh" pada game dummy sehingga guru mengeditnya |
| Sistem siap malam ini tetapi belum diuji di kelas | Cuba dahulu dengan 4 telefon sebelum sesi sebenar |

---

## 15. Pengesahan client

Disahkan pada 31 Disember 2026:

| Perkara | Keputusan | Rujukan |
|---|---|---|
| Markah individu | Semua ahli yang hadir menerima markah kumpulan | BR-10 |
| Pemenang | Markah tertinggi. Masa hanya untuk memecahkan seri | BR-09 |
| Masalah teknikal | Guru boleh reset satu game untuk satu kumpulan | BR-08 |
| Sesi baru | Kelas yang sama boleh mengulang aktiviti pada hari lain sebagai sesi berasingan | BR-16 |
| Susunan game | Satu checkpoint, satu game. 4 jenis game menggantikan 8 jenis dalam PDF | BR-11, Bahagian 7 |
| Had masa | Tiada had masa untuk semua game. Tempoh tetap direkodkan | BR-06 |
| Soalan | Client akan menyerahkan soalan sebenar. Soalan dummy digunakan buat sementara | Bahagian 11 |

**Masih terbuka:**

1. **Nama CP2 hingga CP4:** client perlu mengesahkan nama baru dalam 7.1.
2. **Soalan sebenar:** tarikh client menyerahkannya.

Perkara ini tidak menghalang pembangunan.

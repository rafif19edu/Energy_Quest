-- Data contoh. Dijana oleh "npm run seed". Jalankan sekali selepas schema.sql.
-- Soalan ini untuk ujian sahaja dan perlu disemak oleh guru Sains Sukan.

insert into public.classes (name, sort) values ('Kelas A', 1), ('Kelas B', 2), ('Kelas C', 3);

insert into public.groups (class_id, no, name, code, start_checkpoint)
select c.id, n, 'Kumpulan ' || n, public._new_code(), n
from public.classes c cross join generate_series(1, 4) n;

insert into public.students (class_id, group_id, name)
select g.class_id, g.id, 'Murid ' || lpad(((g.no - 1) * 7 + i)::text, 2, '0')
from public.groups g cross join generate_series(1, 7) i;

with g as (
  insert into public.games (type, title, instructions, bloom, content, status, sample)
  values ('crossword', 'Teka silang kata ATP', 'Baca klu, kemudian isi istilah yang betul dalam petak.', 'C1', '{"words":[{"id":"w1","answer":"ATP","clue":"Apakah sumber tenaga segera yang digunakan oleh otot?"},{"id":"w2","answer":"FOSFAT","clue":"ATP mempunyai tiga kumpulan ini"},{"id":"w3","answer":"LAKTAT","clue":"Bahan yang terhasil daripada piruvat semasa glikolisis anaerobik"},{"id":"w4","answer":"OKSIGEN","clue":"Gas yang diperlukan oleh sistem aerobik"},{"id":"w5","answer":"MITOKONDRIA","clue":"Tempat utama penghasilan ATP secara aerobik"},{"id":"w6","answer":"GLIKOGEN","clue":"Bentuk simpanan karbohidrat dalam otot"}],"layout":{"rows":14,"cols":7,"entries":[{"id":"w6","r":0,"c":5,"dir":"down","len":8,"num":1},{"id":"w5","r":2,"c":1,"dir":"down","len":11,"num":2},{"id":"w1","r":4,"c":0,"dir":"across","len":3,"num":3},{"id":"w4","r":6,"c":0,"dir":"across","len":7,"num":4},{"id":"w2","r":8,"c":4,"dir":"down","len":6,"num":5},{"id":"w3","r":12,"c":0,"dir":"across","len":6,"num":6}]}}'::jsonb, 'published', true)
  returning id)
insert into public.checkpoints (no, title, focus, instructions, game_id, qr_token)
select 1, 'ATP Detective', 'Mengingat istilah dan konsep penghasilan tenaga', 'Cari istilah penting tentang tenaga. Bincang dengan ahli kumpulan sebelum mengisi jawapan.', g.id, public._new_code() from g;

with g as (
  insert into public.games (type, title, instructions, bloom, content, status, sample)
  values ('matching', 'Padankan sistem tenaga', 'Tekan satu item di kiri, kemudian tekan pasangannya di kanan.', 'C2', '{"pairs":[{"id":"p1","left":"Sistem ATP-PC","right":"Lari pecut 100 m"},{"id":"p2","left":"Glikolisis anaerobik","right":"Larian 400 m"},{"id":"p3","left":"Sistem aerobik","right":"Larian jarak jauh"},{"id":"p4","left":"Fosfokreatin","right":"Membantu membentuk semula ATP dengan cepat"},{"id":"p5","left":"Oksigen","right":"Diperlukan untuk penghasilan tenaga secara aerobik"}]}'::jsonb, 'published', true)
  returning id)
insert into public.checkpoints (no, title, focus, instructions, game_id, qr_token)
select 2, 'Energy Match', 'Memahami hubungan antara sistem tenaga dengan aktiviti sukan', 'Padankan setiap sistem atau bahan dengan ciri atau aktiviti yang sesuai.', g.id, public._new_code() from g;

with g as (
  insert into public.games (type, title, instructions, bloom, content, status, sample)
  values ('quiz', 'Kuiz situasi atlet', 'Baca situasi atlet, kemudian pilih jawapan yang paling tepat.', 'C3', '{"questions":[{"id":"q1","scenario":"Seorang atlet melakukan larian pecut 100 meter.","q":"Sistem tenaga manakah yang paling dominan pada permulaan aktiviti tersebut?","options":["Sistem ATP-PC","Glikolisis anaerobik","Sistem aerobik"],"answer":0,"explain":"Aktiviti singkat dan sangat intensif bergantung pada ATP dan fosfokreatin yang tersimpan dalam otot."},{"id":"q2","scenario":"Seorang pelari maraton mengekalkan kelajuan sederhana selama dua jam.","q":"Sistem manakah yang paling dominan?","options":["Sistem aerobik","Sistem ATP-PC","Glikolisis anaerobik"],"answer":0,"explain":"Aktiviti berpanjangan memerlukan bekalan ATP berterusan daripada sistem aerobik."},{"id":"q3","scenario":"Seorang atlet berlari 400 meter pada intensiti tinggi selama kira-kira 50 saat.","q":"Sistem manakah yang banyak menyumbang tenaga?","options":["Glikolisis anaerobik","Sistem ATP-PC sahaja","Sistem aerobik sahaja"],"answer":0,"explain":"Simpanan fosfokreatin cepat berkurang, jadi glikolisis anaerobik menyumbang banyak ATP. Sistem lain tetap berfungsi serentak."},{"id":"q4","scenario":"Seorang penjaga gol melompat sekali untuk menyelamatkan bola.","q":"Sistem manakah yang paling dominan?","options":["Sistem ATP-PC","Glikolisis anaerobik","Sistem aerobik"],"answer":0,"explain":"Satu lompatan mengambil masa sangat singkat dan memerlukan tenaga segera."},{"id":"q5","scenario":"Seorang atlet berehat beberapa minit selepas pecutan.","q":"Apakah yang berlaku kepada simpanan fosfokreatin dalam otot?","options":["Dibentuk semula secara beransur","Terus berkurang","Bertukar menjadi laktat"],"answer":0,"explain":"Semasa rehat, ATP daripada sistem aerobik digunakan untuk membentuk semula fosfokreatin."}]}'::jsonb, 'published', true)
  returning id)
insert into public.checkpoints (no, title, focus, instructions, game_id, qr_token)
select 3, 'Athlete Scenario', 'Mengaplikasikan pengetahuan dalam situasi atlet sebenar', 'Bayangkan anda jurulatih. Kenal pasti sistem tenaga yang digunakan oleh atlet.', g.id, public._new_code() from g;

with g as (
  insert into public.games (type, title, instructions, bloom, content, status, sample)
  values ('spoterror', 'Misi cari kesalahan', 'Pilih kenyataan yang salah, sahkan pilihan, kemudian pilih pembetulan yang tepat.', 'C2/C3', '{"statements":[{"image":null,"image_alt":null,"id":"s1","text":"ATP merupakan sumber tenaga segera untuk pengecutan otot.","wrong":false},{"image":null,"image_alt":null,"id":"s2","text":"Sistem ATP-PC membekalkan tenaga untuk aktiviti berintensiti tinggi dalam tempoh singkat.","wrong":false},{"image":null,"image_alt":null,"id":"s3","text":"Sistem aerobik tidak memerlukan oksigen untuk menghasilkan tenaga.","wrong":true,"answer":0,"corrections":["Sistem aerobik memerlukan oksigen untuk menghasilkan tenaga.","Sistem aerobik hanya memerlukan laktat.","Sistem aerobik hanya berfungsi semasa rehat."],"explain":"Aerobik bermaksud dengan oksigen."},{"image":null,"image_alt":null,"id":"s4","text":"Sistem aerobik penting dalam aktiviti berpanjangan.","wrong":false},{"image":null,"image_alt":null,"id":"s5","text":"Glikolisis anaerobik menghasilkan lebih banyak ATP bagi setiap glukosa berbanding sistem aerobik.","wrong":true,"answer":0,"corrections":["Glikolisis anaerobik menghasilkan lebih sedikit ATP bagi setiap glukosa berbanding sistem aerobik.","Kedua-duanya menghasilkan jumlah ATP yang sama.","Glikolisis anaerobik tidak menghasilkan ATP."],"explain":"Sistem aerobik menguraikan glukosa dengan lengkap, jadi hasil ATP jauh lebih banyak."}]}'::jsonb, 'published', true)
  returning id)
insert into public.checkpoints (no, title, focus, instructions, game_id, qr_token)
select 4, 'Energy Inspector', 'Mengesan dan membetulkan fakta yang salah tentang sistem tenaga', 'Anda ialah Energy Inspector. Periksa setiap kenyataan dengan teliti sebelum mengesahkan pilihan.', g.id, public._new_code() from g;

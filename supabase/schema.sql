-- Energy Quest: struktur database, keselamatan dan logik server.
-- Jalankan fail ini sekali dalam Supabase > SQL Editor, kemudian jalankan seed.sql.

-- ---------------------------------------------------------------------------
-- Jadual
-- ---------------------------------------------------------------------------

create table public.teachers (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  sort int not null default 0
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  no int not null check (no between 1 and 4),
  name text not null check (length(trim(name)) between 1 and 40),
  code text not null unique,
  start_checkpoint int not null check (start_checkpoint between 1 and 4),
  unique (class_id, no)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  group_id uuid references public.groups (id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);
create index on public.students (class_id);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('crossword', 'matching', 'quiz', 'spoterror')),
  title text not null check (length(trim(title)) between 1 and 80),
  instructions text not null default '',
  bloom text not null default 'C1',
  points int not null default 10 check (points between 1 and 100),
  content jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  sample boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.checkpoints (
  id uuid primary key default gen_random_uuid(),
  no int not null unique check (no between 1 and 4),
  title text not null,
  focus text not null default '',
  instructions text not null default '',
  game_id uuid references public.games (id) on delete set null,
  qr_token text not null unique
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  require_scan boolean not null default true,
  enforce_rotation boolean not null default false,
  show_answers text not null default 'after_submit' check (show_answers in ('after_submit', 'after_session'))
);
-- BR-12: satu sesi aktif sahaja pada satu masa.
create unique index one_active_session on public.sessions ((true)) where ended_at is null;
create index on public.sessions (class_id, started_at desc);

create table public.session_games (
  session_id uuid not null references public.sessions (id) on delete cascade,
  checkpoint_id uuid not null references public.checkpoints (id),
  game_id uuid not null references public.games (id),
  primary key (session_id, checkpoint_id) -- BR-11
);

create table public.session_groups (
  session_id uuid not null references public.sessions (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  joined_at timestamptz,
  last_seen timestamptz,
  last_activity timestamptz,
  current_game_id uuid references public.games (id) on delete set null,
  answered int not null default 0,
  help_requested_at timestamptz,
  primary key (session_id, group_id)
);

create table public.session_attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  student_id uuid references public.students (id) on delete set null,
  group_id uuid references public.groups (id) on delete set null,
  name text not null,
  present boolean not null default true
);
create index on public.session_attendance (session_id);

create table public.checkpoint_visits (
  session_id uuid not null references public.sessions (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  checkpoint_id uuid not null references public.checkpoints (id),
  scanned_at timestamptz not null default now(),
  primary key (session_id, group_id, checkpoint_id)
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  game_id uuid not null references public.games (id),
  checkpoint_id uuid not null references public.checkpoints (id),
  started_at timestamptz not null default now(),
  selection_locked jsonb,
  submitted_at timestamptz,
  duration_sec int,
  score int not null default 0,
  max_score int not null default 0,
  correct int not null default 0,
  total int not null default 0,
  results jsonb,
  late boolean not null default false,
  unique (session_id, group_id, game_id) -- BR-07
);

create table public.group_tokens (
  token_hash text primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.group_tokens (group_id);

create table public.login_failures (
  ip text not null,
  at timestamptz not null default now()
);
create index on public.login_failures (ip, at);

-- ---------------------------------------------------------------------------
-- Fungsi bantuan (tidak boleh dipanggil dari browser)
-- ---------------------------------------------------------------------------

-- Kod 6 aksara tanpa 0, O, 1, I dan L.
create function public._new_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text;
begin
  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_code := '';
    for i in 0..5 loop
      v_code := v_code || substr(alphabet, get_byte(v_bytes, i) % 31 + 1, 1);
    end loop;
    exit when not exists (select 1 from groups where code = v_code)
      and not exists (select 1 from checkpoints where qr_token = v_code);
  end loop;
  return v_code;
end $$;

create function public._hash(p text) returns text
language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(p, 'UTF8')), 'hex')
$$;

create function public.is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from teachers where user_id = auth.uid())
$$;

create function public._need_teacher() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_teacher() then
    raise exception 'Akaun ini bukan akaun guru.' using errcode = '42501';
  end if;
end $$;

create function public._group_from_token(p_token text) returns public.groups
language plpgsql stable security definer set search_path = public as $$
declare g groups;
begin
  select gr.* into g from group_tokens t join groups gr on gr.id = t.group_id
  where t.token_hash = _hash(coalesce(p_token, ''));
  if g.id is null then
    raise exception 'TOKEN_TIDAK_SAH';
  end if;
  return g;
end $$;

create function public._active_session(p_class uuid) returns public.sessions
language sql stable security definer set search_path = public as $$
  select * from sessions where class_id = p_class and ended_at is null limit 1
$$;

-- Bilangan item yang perlu dijawab. Spot the Error: cari + betulkan bagi setiap kesalahan.
create function public._items(p_type text, p_content jsonb) returns int
language sql immutable set search_path = public as $$
  select case p_type
    when 'crossword' then jsonb_array_length(p_content -> 'words')
    when 'matching' then jsonb_array_length(p_content -> 'pairs')
    when 'quiz' then jsonb_array_length(p_content -> 'questions')
    when 'spoterror' then 2 * (select count(*)::int from jsonb_array_elements(p_content -> 'statements') s
                               where (s ->> 'wrong')::boolean)
  end
$$;

-- Kandungan untuk telefon: tanpa jawapan (BR-14), susunan tetap bagi setiap cubaan.
create function public._public_content(p_type text, p_content jsonb, p_attempt uuid, p_locked jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare k text := p_attempt::text;
begin
  if p_type = 'crossword' then
    return jsonb_build_object(
      'layout', p_content -> 'layout',
      'clues', (select jsonb_object_agg(w ->> 'id', w ->> 'clue') from jsonb_array_elements(p_content -> 'words') w));
  elsif p_type = 'matching' then
    return jsonb_build_object(
      'lefts', (select jsonb_agg(jsonb_build_object('id', p ->> 'id', 'text', p ->> 'left') order by md5(k || (p ->> 'left')))
                from jsonb_array_elements(p_content -> 'pairs') p),
      'rights', (select jsonb_agg(p ->> 'right' order by md5(k || 'r' || (p ->> 'right')))
                 from jsonb_array_elements(p_content -> 'pairs') p));
  elsif p_type = 'quiz' then
    return jsonb_build_object('questions', (
      select jsonb_agg(jsonb_build_object(
        'id', q ->> 'id', 'scenario', q ->> 'scenario', 'q', q ->> 'q',
        'options', (select jsonb_agg(o order by md5(k || (q ->> 'id') || o)) from jsonb_array_elements_text(q -> 'options') o)
      ) order by md5(k || (q ->> 'id')))
      from jsonb_array_elements(p_content -> 'questions') q));
  else
    return jsonb_build_object(
      'count', _items(p_type, p_content) / 2,
      'statements', (select jsonb_agg(jsonb_build_object('id', s ->> 'id', 'text', s ->> 'text',
                        'image', s ->> 'image', 'image_alt', s ->> 'image_alt') order by md5(k || (s ->> 'id')))
                     from jsonb_array_elements(p_content -> 'statements') s),
      'locked', p_locked,
      -- Pilihan pembetulan hanya wujud selepas pilihan dikunci.
      'corrections', case when p_locked is null then null else coalesce((
        select jsonb_object_agg(s ->> 'id', (select jsonb_agg(o order by md5(k || (s ->> 'id') || o))
                                             from jsonb_array_elements_text(s -> 'corrections') o))
        from jsonb_array_elements(p_content -> 'statements') s
        where (s ->> 'wrong')::boolean and p_locked ? (s ->> 'id')), '{}'::jsonb) end);
  end if;
end $$;

-- Semak jawapan. Pulangkan senarai keputusan; part 'silap' tidak dikira dalam markah.
create function public._grade(p_type text, p_content jsonb, p_answers jsonb, p_locked jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare
  a jsonb := case when jsonb_typeof(p_answers) = 'object' then p_answers else '{}'::jsonb end;
  v_out jsonb;
begin
  if p_type = 'crossword' then
    select jsonb_agg(jsonb_build_object('id', w ->> 'id', 'label', w ->> 'clue',
      'given', nullif(upper(regexp_replace(coalesce(a ->> (w ->> 'id'), ''), '[^A-Za-z]', '', 'g')), ''),
      'answer', w ->> 'answer',
      'correct', upper(regexp_replace(coalesce(a ->> (w ->> 'id'), ''), '[^A-Za-z]', '', 'g')) = upper(w ->> 'answer')) order by o)
    into v_out from jsonb_array_elements(p_content -> 'words') with ordinality t(w, o);
  elsif p_type = 'matching' then
    select jsonb_agg(jsonb_build_object('id', p ->> 'id', 'label', p ->> 'left', 'given', a ->> (p ->> 'id'),
      'answer', p ->> 'right', 'correct', coalesce(a ->> (p ->> 'id') = p ->> 'right', false)) order by o)
    into v_out from jsonb_array_elements(p_content -> 'pairs') with ordinality t(p, o);
  elsif p_type = 'quiz' then
    select jsonb_agg(jsonb_build_object('id', q ->> 'id',
      'label', trim(coalesce(q ->> 'scenario', '') || ' ' || (q ->> 'q')), 'given', a ->> (q ->> 'id'),
      'answer', q -> 'options' ->> (q ->> 'answer')::int, 'explain', q ->> 'explain',
      'correct', coalesce(a ->> (q ->> 'id') = q -> 'options' ->> (q ->> 'answer')::int, false)) order by o)
    into v_out from jsonb_array_elements(p_content -> 'questions') with ordinality t(q, o);
  else
    select jsonb_agg(r order by o, ord) into v_out from (
      select o, 1 as ord, jsonb_build_object('id', (s ->> 'id') || ':cari', 'part', 'cari', 'label', s ->> 'text',
        'given', case when p_locked ? (s ->> 'id') then 'Dijumpai' else 'Tidak dijumpai' end,
        'answer', 'Kenyataan ini salah', 'correct', p_locked ? (s ->> 'id')) as r
      from jsonb_array_elements(p_content -> 'statements') with ordinality t(s, o) where (s ->> 'wrong')::boolean
      union all
      select o, 2, jsonb_build_object('id', (s ->> 'id') || ':betulkan', 'part', 'betulkan', 'label', s ->> 'text',
        'given', case when p_locked ? (s ->> 'id') then a ->> (s ->> 'id') end,
        'answer', s -> 'corrections' ->> (s ->> 'answer')::int, 'explain', s ->> 'explain',
        'correct', p_locked ? (s ->> 'id') and coalesce(a ->> (s ->> 'id') = s -> 'corrections' ->> (s ->> 'answer')::int, false))
      from jsonb_array_elements(p_content -> 'statements') with ordinality t(s, o) where (s ->> 'wrong')::boolean
      union all
      select o, 3, jsonb_build_object('id', (s ->> 'id') || ':silap', 'part', 'silap', 'label', s ->> 'text',
        'given', 'Ditanda salah', 'answer', 'Kenyataan ini betul', 'correct', false)
      from jsonb_array_elements(p_content -> 'statements') with ordinality t(s, o)
      where not (s ->> 'wrong')::boolean and p_locked ? (s ->> 'id')
    ) x;
  end if;
  return coalesce(v_out, '[]'::jsonb);
end $$;

-- BR-09: markah tertinggi, kemudian masa terpendek.
create function public._ranking(p_session uuid)
returns table (group_id uuid, score int, max_score int, duration int, done int, rank int)
language sql stable security definer set search_path = public as $$
  with t as (
    select sg.group_id, coalesce(sum(a.score), 0)::int as score, coalesce(sum(a.max_score), 0)::int as max_score,
      coalesce(sum(a.duration_sec), 0)::int as duration, count(a.id)::int as done
    from session_groups sg
    left join attempts a on a.session_id = sg.session_id and a.group_id = sg.group_id and a.submitted_at is not null
    where sg.session_id = p_session group by sg.group_id)
  select t.group_id, t.score, t.max_score, t.duration, t.done,
    case when t.done > 0 then (rank() over (order by (t.done = 0), t.score desc, t.duration))::int end
  from t
$$;

-- BR-04: stesen seterusnya mengikut giliran.
create function public._next_checkpoint(p_session uuid, p_group uuid) returns int
language sql stable security definer set search_path = public as $$
  select n from (select i, (g.start_checkpoint - 1 + i) % 4 + 1 as n from groups g, generate_series(0, 3) i where g.id = p_group) r
  where not exists (select 1 from attempts a join checkpoints c on c.id = a.checkpoint_id
    where a.session_id = p_session and a.group_id = p_group and a.submitted_at is not null and c.no = r.n)
  order by i limit 1
$$;

create function public._touch(p_session uuid, p_group uuid) returns void
language sql security definer set search_path = public as $$
  update session_groups set joined_at = coalesce(joined_at, now()), last_seen = now()
  where session_id = p_session and group_id = p_group
$$;

create function public._attempt_result(p_attempt uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', a.id, 'game_id', a.game_id, 'type', g.type, 'title', g.title,
    'checkpoint_no', c.no, 'checkpoint_title', c.title,
    'score', a.score, 'max', a.max_score, 'correct', a.correct, 'total', a.total, 'duration', a.duration_sec,
    'late', a.late, 'submitted_at', a.submitted_at,
    'answers_hidden', s.ended_at is null and s.show_answers = 'after_session',
    'results', case when s.ended_at is null and s.show_answers = 'after_session' then null else a.results end)
  from attempts a join games g on g.id = a.game_id join checkpoints c on c.id = a.checkpoint_id
  join sessions s on s.id = a.session_id where a.id = p_attempt
$$;

-- ---------------------------------------------------------------------------
-- Fungsi kumpulan (murid)
-- ---------------------------------------------------------------------------

create function public.g_login(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip text := coalesce(v_headers ->> 'cf-connecting-ip', split_part(v_headers ->> 'x-forwarded-for', ',', 1), 'local');
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  g groups;
begin
  delete from login_failures where at < now() - interval '1 hour';
  if (select count(*) from login_failures where ip = v_ip and at > now() - interval '10 minutes') >= 100 then
    return jsonb_build_object('ok', false, 'message', 'Terlalu banyak cubaan. Tunggu 10 minit, kemudian cuba lagi.');
  end if;
  select * into g from groups where code = v_code;
  if g.id is null then
    insert into login_failures (ip) values (v_ip);
    return jsonb_build_object('ok', false, 'message', 'Kod ini tidak dijumpai. Semak kad kumpulan dan cuba lagi.');
  end if;
  delete from group_tokens where group_id = g.id; -- satu telefon bagi setiap kumpulan
  insert into group_tokens (token_hash, group_id) values (_hash(v_token), g.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'no', g.no, 'name', g.name);
end $$;

create function public.g_logout(p_token text) returns void
language sql volatile security definer set search_path = public as $$
  delete from group_tokens where token_hash = _hash(coalesce(p_token, ''))
$$;

create function public.g_home(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups := _group_from_token(p_token);
  s sessions := _active_session(g.class_id);
  v_last uuid;
  v_next int;
  r record;
begin
  if s.id is not null then
    perform _touch(s.id, g.id);
    v_next := _next_checkpoint(s.id, g.id);
    select * into r from _ranking(s.id) k where k.group_id = g.id;
  else
    select ss.id into v_last from sessions ss join session_groups sg on sg.session_id = ss.id and sg.group_id = g.id
    where ss.ended_at > now() - interval '3 hours' and sg.joined_at is not null order by ss.ended_at desc limit 1;
    select * into r from _ranking(v_last) k where k.group_id = g.id;
  end if;
  return jsonb_build_object(
    'group', jsonb_build_object('id', g.id, 'no', g.no, 'name', g.name,
      'class_name', (select name from classes where id = g.class_id),
      'members', coalesce((select jsonb_agg(st.name order by st.name) from students st where st.group_id = g.id), '[]')),
    'session', case when s.id is not null then jsonb_build_object('id', s.id, 'started_at', s.started_at,
      'require_scan', s.require_scan, 'enforce_rotation', s.enforce_rotation) end,
    'last_session', v_last,
    'next_no', v_next,
    'score', coalesce(r.score, 0), 'max', coalesce(r.max_score, 0), 'duration', coalesce(r.duration, 0),
    'done', coalesce(r.done, 0), 'rank', r.rank,
    'help', (select help_requested_at is not null from session_groups where session_id = s.id and group_id = g.id),
    'checkpoints', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'no', c.no, 'title', c.title, 'focus', c.focus,
        'instructions', c.instructions,
        'opened', not s.require_scan or exists (select 1 from checkpoint_visits v
          where v.session_id = s.id and v.group_id = g.id and v.checkpoint_id = c.id),
        'status', case when a.submitted_at is not null then 'selesai' when a.id is not null then 'sedang' else 'belum' end,
        'game', jsonb_build_object('id', gm.id, 'type', gm.type, 'title', gm.title, 'instructions', gm.instructions,
          'items', _items(gm.type, gm.content), 'points', gm.points, 'sample', gm.sample),
        'attempt', case when a.submitted_at is not null then jsonb_build_object('id', a.id, 'score', a.score,
          'max', a.max_score, 'duration', a.duration_sec) end) order by c.no)
      from session_games sg join checkpoints c on c.id = sg.checkpoint_id join games gm on gm.id = sg.game_id
      left join attempts a on a.session_id = s.id and a.group_id = g.id and a.game_id = gm.id
      where sg.session_id = s.id), '[]'));
end $$;

create function public.g_scan(p_token text, p_qr text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups := _group_from_token(p_token);
  s sessions := _active_session(g.class_id);
  c checkpoints;
  v_next int;
begin
  if s.id is null then raise exception 'Sesi belum bermula. Tunggu arahan guru.'; end if;
  select * into c from checkpoints where qr_token = upper(regexp_replace(coalesce(p_qr, ''), '[^A-Za-z0-9]', '', 'g'));
  if c.id is null then raise exception 'Kod stesen ini tidak dijumpai. Semak kod di bawah QR.'; end if;
  v_next := _next_checkpoint(s.id, g.id);
  if s.enforce_rotation and c.no <> v_next and not exists (select 1 from checkpoint_visits v
      where v.session_id = s.id and v.group_id = g.id and v.checkpoint_id = c.id) then
    raise exception 'Ini stesen CP%. Giliran kumpulan anda sekarang ialah CP%.', c.no, v_next;
  end if;
  insert into checkpoint_visits (session_id, group_id, checkpoint_id) values (s.id, g.id, c.id) on conflict do nothing;
  perform _touch(s.id, g.id);
  return jsonb_build_object('checkpoint_id', c.id, 'no', c.no, 'next_no', v_next);
end $$;

create function public.g_start(p_token text, p_game uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups := _group_from_token(p_token);
  s sessions := _active_session(g.class_id);
  c checkpoints;
  gm games;
  a attempts;
  v_next int;
begin
  if s.id is null then raise exception 'Sesi belum bermula atau sudah tamat.'; end if;
  select cp.* into c from session_games sg join checkpoints cp on cp.id = sg.checkpoint_id
  where sg.session_id = s.id and sg.game_id = p_game;
  if c.id is null then raise exception 'Game ini tiada dalam sesi sekarang.'; end if;
  select * into gm from games where id = p_game;
  select * into a from attempts where session_id = s.id and group_id = g.id and game_id = p_game;
  if a.id is null then
    if s.require_scan and not exists (select 1 from checkpoint_visits v
        where v.session_id = s.id and v.group_id = g.id and v.checkpoint_id = c.id) then
      raise exception 'Scan QR di stesen CP% dahulu.', c.no;
    end if;
    v_next := _next_checkpoint(s.id, g.id);
    if s.enforce_rotation and c.no <> v_next then
      raise exception 'Giliran kumpulan anda sekarang ialah CP%.', v_next;
    end if;
    insert into attempts (session_id, group_id, game_id, checkpoint_id, total, max_score)
    values (s.id, g.id, p_game, c.id, _items(gm.type, gm.content), _items(gm.type, gm.content) * gm.points)
    on conflict (session_id, group_id, game_id) do update set game_id = excluded.game_id
    returning * into a;
    update session_groups set answered = 0 where session_id = s.id and group_id = g.id;
  end if;
  perform _touch(s.id, g.id);
  if a.submitted_at is null then
    update session_groups set current_game_id = p_game, last_activity = now()
    where session_id = s.id and group_id = g.id;
  end if;
  return jsonb_build_object('attempt_id', a.id, 'submitted', a.submitted_at is not null,
    'elapsed', extract(epoch from now() - a.started_at)::int,
    'checkpoint', jsonb_build_object('no', c.no, 'title', c.title),
    'game', jsonb_build_object('id', gm.id, 'type', gm.type, 'title', gm.title, 'instructions', gm.instructions,
      'points', gm.points, 'items', a.total, 'sample', gm.sample),
    'content', case when a.submitted_at is null then _public_content(gm.type, gm.content, a.id, a.selection_locked) end);
end $$;

create function public.g_lock_errors(p_token text, p_attempt uuid, p_selected jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups := _group_from_token(p_token);
  a attempts;
  gm games;
  v_sel jsonb;
begin
  select * into a from attempts where id = p_attempt and group_id = g.id for update;
  if a.id is null then raise exception 'CUBAAN_TIADA'; end if;
  select * into gm from games where id = a.game_id;
  if gm.type <> 'spoterror' then raise exception 'Game ini tiada langkah sahkan pilihan.'; end if;
  if a.selection_locked is null and a.submitted_at is null then
    if jsonb_typeof(p_selected) is distinct from 'array' then raise exception 'Pilihan tidak sah.'; end if;
    select jsonb_agg(distinct s ->> 'id') into v_sel
    from jsonb_array_elements(gm.content -> 'statements') s where p_selected ? (s ->> 'id');
    if v_sel is null then raise exception 'Pilih sekurang-kurangnya satu kenyataan.'; end if;
    if jsonb_array_length(v_sel) > _items(gm.type, gm.content) / 2 then
      raise exception 'Pilihan melebihi bilangan kesalahan.';
    end if;
    update attempts set selection_locked = v_sel where id = a.id returning * into a;
  end if;
  return _public_content(gm.type, gm.content, a.id, a.selection_locked);
end $$;

create function public.g_submit(p_token text, p_attempt uuid, p_answers jsonb, p_duration int default null, p_queued boolean default false)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups := _group_from_token(p_token);
  a attempts;
  gm games;
  s sessions;
  v_res jsonb;
  v_correct int;
  v_elapsed int;
begin
  select * into a from attempts where id = p_attempt and group_id = g.id for update;
  if a.id is null then raise exception 'CUBAAN_TIADA'; end if;
  if a.submitted_at is null then
    select * into s from sessions where id = a.session_id;
    if s.ended_at < now() - interval '24 hours' then raise exception 'CUBAAN_TIADA'; end if;
    select * into gm from games where id = a.game_id;
    if gm.type = 'spoterror' and a.selection_locked is null then
      raise exception 'Sahkan pilihan kesalahan dahulu.';
    end if;
    v_res := _grade(gm.type, gm.content, p_answers, a.selection_locked);
    select count(*) filter (where (x ->> 'correct')::boolean and coalesce(x ->> 'part', '') <> 'silap')
    into v_correct from jsonb_array_elements(v_res) x;
    v_elapsed := greatest(1, extract(epoch from now() - a.started_at)::int);
    update attempts set submitted_at = now(), results = v_res, correct = v_correct,
      score = v_correct * gm.points, max_score = a.total * gm.points,
      -- Masa telefon hanya diterima untuk jawapan yang tertangguh, dan ditanda lewat.
      duration_sec = case when p_queued then greatest(1, least(coalesce(p_duration, v_elapsed), v_elapsed)) else v_elapsed end,
      late = p_queued or s.ended_at is not null
    where id = a.id;
    update session_groups set current_game_id = null, answered = 0, last_activity = now(), last_seen = now()
    where session_id = a.session_id and group_id = g.id;
  end if;
  return _attempt_result(a.id) || jsonb_build_object(
    'done', (select done from _ranking(a.session_id) k where k.group_id = g.id),
    'rank', (select k.rank from _ranking(a.session_id) k where k.group_id = g.id),
    'next_no', _next_checkpoint(a.session_id, g.id));
end $$;

create function public.g_ping(p_token text, p_game uuid, p_answered int, p_active boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups := _group_from_token(p_token);
  s sessions := _active_session(g.class_id);
begin
  update session_groups set joined_at = coalesce(joined_at, now()), last_seen = now(),
    answered = coalesce(p_answered, answered),
    last_activity = case when p_active then now() else last_activity end
  where session_id = s.id and group_id = g.id;
end $$;

create function public.g_help(p_token text, p_on boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups := _group_from_token(p_token);
  s sessions := _active_session(g.class_id);
begin
  if s.id is null then raise exception 'Sesi belum bermula.'; end if;
  update session_groups set help_requested_at = case when p_on then coalesce(help_requested_at, now()) end, last_seen = now()
  where session_id = s.id and group_id = g.id;
end $$;

create function public.g_review(p_token text, p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g groups := _group_from_token(p_token);
begin
  if not exists (select 1 from attempts where id = p_attempt and group_id = g.id and submitted_at is not null) then
    raise exception 'CUBAAN_TIADA';
  end if;
  return _attempt_result(p_attempt);
end $$;

create function public.g_history(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g groups := _group_from_token(p_token);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'started_at', s.started_at, 'active', s.ended_at is null,
      'score', k.score, 'max', k.max_score, 'rank', k.rank, 'duration', k.duration,
      'attempts', (select jsonb_agg(_attempt_result(a.id) - 'results' order by c.no) from attempts a
        join checkpoints c on c.id = a.checkpoint_id
        where a.session_id = s.id and a.group_id = g.id and a.submitted_at is not null)) order by s.started_at desc)
    from sessions s join session_groups sg on sg.session_id = s.id and sg.group_id = g.id
    cross join lateral (select * from _ranking(s.id) r where r.group_id = g.id) k
    where k.done > 0), '[]');
end $$;

-- ---------------------------------------------------------------------------
-- Fungsi guru
-- ---------------------------------------------------------------------------

create function public.t_me() returns boolean
language sql stable security definer set search_path = public as $$ select is_teacher() $$;

create function public.t_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform _need_teacher();
  return jsonb_build_object(
    'active', (select jsonb_build_object('id', s.id, 'class_id', s.class_id, 'class_name', c.name, 'started_at', s.started_at)
               from sessions s join classes c on c.id = s.class_id where s.ended_at is null),
    'checkpoints', (select jsonb_agg(jsonb_build_object('no', c.no, 'title', c.title, 'game', g.title,
        'ready', coalesce(g.status = 'published', false)) order by c.no)
      from checkpoints c left join games g on g.id = c.game_id),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name,
        'students', (select count(*) from students where class_id = c.id),
        'sessions', (select count(*) from sessions where class_id = c.id),
        'avg_pct', (select round(100.0 * sum(a.score) / nullif(sum(a.max_score), 0)) from attempts a
          join sessions s on s.id = a.session_id where s.class_id = c.id and a.submitted_at is not null),
        'last_session', l.started_at,
        'cp_done', (select jsonb_agg((select count(*) from attempts a where a.session_id = l.id
            and a.checkpoint_id = cp.id and a.submitted_at is not null) order by cp.no) from checkpoints cp)
      ) order by c.sort, c.name)
      from classes c left join lateral (select * from sessions where class_id = c.id order by started_at desc limit 1) l on true), '[]'));
end $$;

create function public.t_class(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform _need_teacher();
  return jsonb_build_object(
    'id', p_class, 'name', (select name from classes where id = p_class),
    'groups', (select jsonb_agg(jsonb_build_object('id', id, 'no', no, 'name', name, 'code', code,
      'start_checkpoint', start_checkpoint) order by no) from groups where class_id = p_class),
    'students', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'group_id', group_id) order by name)
      from students where class_id = p_class), '[]'));
end $$;

create function public.t_rename_class(p_class uuid, p_name text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  update classes set name = trim(p_name) where id = p_class;
end $$;

-- Tambah murid dan letak dalam kumpulan yang paling sedikit ahli.
create function public.t_add_students(p_class uuid, p_names jsonb) returns int
language plpgsql volatile security definer set search_path = public as $$
declare
  v_name text;
  v_group uuid;
  v_id uuid;
  v_n int := 0;
  s sessions;
begin
  perform _need_teacher();
  s := _active_session(p_class);
  for v_name in select trim(x) from jsonb_array_elements_text(p_names) x loop
    continue when v_name = '';
    select g.id into v_group from groups g left join students st on st.group_id = g.id
    where g.class_id = p_class group by g.id, g.no order by count(st.id), g.no limit 1;
    insert into students (class_id, group_id, name) values (p_class, v_group, left(v_name, 80)) returning id into v_id;
    if s.id is not null then
      insert into session_attendance (session_id, student_id, group_id, name) values (s.id, v_id, v_group, left(v_name, 80));
    end if;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

create function public.t_update_student(p_id uuid, p_name text, p_group uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  if not exists (select 1 from groups g join students s on s.class_id = g.class_id where g.id = p_group and s.id = p_id) then
    raise exception 'Kumpulan ini bukan dalam kelas murid.';
  end if;
  update students set name = trim(p_name), group_id = p_group where id = p_id;
  update session_attendance set name = trim(p_name), group_id = p_group
  where student_id = p_id and session_id in (select id from sessions where ended_at is null);
end $$;

create function public.t_delete_student(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  delete from students where id = p_id;
end $$;

create function public.t_shuffle_groups(p_class uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare s sessions;
begin
  perform _need_teacher();
  s := _active_session(p_class);
  if s.id is not null then raise exception 'Kumpulan tidak boleh diagih semula semasa sesi berjalan.'; end if;
  with r as (select id, (row_number() over (order by random()) - 1) % 4 + 1 as n from students where class_id = p_class)
  update students st set group_id = g.id from r join groups g on g.class_id = p_class and g.no = r.n where st.id = r.id;
end $$;

create function public.t_update_group(p_id uuid, p_name text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  update groups set name = trim(p_name) where id = p_id;
end $$;

create function public.t_regen_code(p_group uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v text := _new_code();
begin
  perform _need_teacher();
  update groups set code = v where id = p_group;
  delete from group_tokens where group_id = p_group;
  return v;
end $$;

create function public.t_checkpoints() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform _need_teacher();
  return (select jsonb_agg(jsonb_build_object('id', id, 'no', no, 'title', title, 'focus', focus,
    'instructions', instructions, 'game_id', game_id, 'qr_token', qr_token) order by no) from checkpoints);
end $$;

create function public.t_save_checkpoint(p_id uuid, p_title text, p_focus text, p_instructions text, p_game uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  if exists (select 1 from sessions where ended_at is null)
     and p_game is distinct from (select game_id from checkpoints where id = p_id) then
    raise exception 'Game checkpoint tidak boleh ditukar semasa sesi berjalan. Tamatkan sesi dahulu.';
  end if;
  if p_game is not null and not exists (select 1 from games where id = p_game and status = 'published') then
    raise exception 'Terbitkan game ini dahulu sebelum meletakkannya di checkpoint.';
  end if;
  if exists (select 1 from checkpoints where game_id = p_game and id <> p_id) then
    raise exception 'Game ini sudah digunakan di checkpoint lain.';
  end if;
  update checkpoints set title = trim(p_title), focus = trim(p_focus), instructions = trim(p_instructions), game_id = p_game
  where id = p_id;
end $$;

create function public.t_games() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform _need_teacher();
  return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'type', g.type, 'title', g.title,
    'instructions', g.instructions, 'bloom', g.bloom, 'points', g.points, 'content', g.content, 'status', g.status,
    'sample', g.sample, 'items', _items(g.type, g.content),
    'checkpoint_no', (select no from checkpoints where game_id = g.id),
    'locked', exists (select 1 from session_games sg join sessions s on s.id = sg.session_id
      where sg.game_id = g.id and s.ended_at is null)) order by (select no from checkpoints where game_id = g.id) nulls last, g.title)
    from games g where g.status <> 'archived'), '[]');
end $$;

create function public._check_unlocked(p_game uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from session_games sg join sessions s on s.id = sg.session_id
             where sg.game_id = p_game and s.ended_at is null) then
    raise exception 'Game ini sedang digunakan dalam sesi. Tamatkan sesi, atau salin game ini untuk membuat versi baru.';
  end if;
end $$;

create function public.t_save_game(p_id uuid, p_type text, p_title text, p_instructions text, p_bloom text,
  p_points int, p_content jsonb, p_status text) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := p_id;
begin
  perform _need_teacher();
  if p_status not in ('draft', 'published') then raise exception 'Status tidak sah.'; end if;
  if p_status = 'published' and coalesce(_items(p_type, p_content), 0) < 1 then
    raise exception 'Game ini belum ada soalan.';
  end if;
  if v_id is null then
    insert into games (type, title, instructions, bloom, points, content, status)
    values (p_type, trim(p_title), trim(p_instructions), p_bloom, p_points, p_content, p_status) returning id into v_id;
  else
    perform _check_unlocked(v_id);
    if p_status = 'draft' and exists (select 1 from checkpoints where game_id = v_id) then
      raise exception 'Game ini berada di checkpoint. Keluarkan dari checkpoint sebelum menjadikannya draf.';
    end if;
    update games set title = trim(p_title), instructions = trim(p_instructions), bloom = p_bloom, points = p_points,
      content = p_content, status = p_status, sample = false, updated_at = now() where id = v_id and type = p_type;
  end if;
  return v_id;
end $$;

create function public.t_delete_game(p_id uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  perform _check_unlocked(p_id);
  update checkpoints set game_id = null where game_id = p_id;
  if exists (select 1 from session_games where game_id = p_id) then
    update games set status = 'archived' where id = p_id;
    return 'archived';
  end if;
  delete from games where id = p_id;
  return 'deleted';
end $$;

create function public.t_start_session(p_class uuid, p_absent jsonb, p_require_scan boolean,
  p_enforce_rotation boolean, p_show_answers text) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  v_id uuid;
  v_missing text;
begin
  perform _need_teacher();
  if exists (select 1 from sessions where ended_at is null) then
    raise exception 'Ada sesi yang masih berjalan. Tamatkan sesi itu dahulu.';
  end if;
  select string_agg('CP' || c.no, ', ' order by c.no) into v_missing
  from checkpoints c left join games g on g.id = c.game_id and g.status = 'published' where g.id is null;
  if v_missing is not null then raise exception 'Checkpoint ini belum ada game: %.', v_missing; end if;
  insert into sessions (class_id, require_scan, enforce_rotation, show_answers)
  values (p_class, p_require_scan, p_enforce_rotation, p_show_answers) returning id into v_id;
  insert into session_games select v_id, id, game_id from checkpoints;
  insert into session_groups (session_id, group_id) select v_id, id from groups where class_id = p_class;
  insert into session_attendance (session_id, student_id, group_id, name, present)
  select v_id, id, group_id, name, not coalesce(p_absent, '[]'::jsonb) ? id::text from students where class_id = p_class;
  return v_id;
end $$;

create function public.t_end_session(p_session uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  update sessions set ended_at = now() where id = p_session and ended_at is null;
end $$;

create function public.t_live(p_session uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sessions;
begin
  perform _need_teacher();
  select * into s from sessions where id = p_session;
  if s.id is null then raise exception 'Sesi tidak dijumpai.'; end if;
  return jsonb_build_object(
    'session', jsonb_build_object('id', s.id, 'class_name', (select name from classes where id = s.class_id),
      'started_at', s.started_at, 'ended_at', s.ended_at, 'require_scan', s.require_scan,
      'enforce_rotation', s.enforce_rotation, 'show_answers', s.show_answers),
    'now', now(),
    'students', (select count(*) from session_attendance where session_id = s.id),
    'present', (select count(*) from session_attendance where session_id = s.id and present),
    'checkpoints', (select jsonb_agg(jsonb_build_object('id', c.id, 'no', c.no, 'title', c.title, 'game_id', g.id,
        'game', g.title, 'items', _items(g.type, g.content)) order by c.no)
      from session_games sg join checkpoints c on c.id = sg.checkpoint_id join games g on g.id = sg.game_id where sg.session_id = s.id),
    'groups', (select jsonb_agg(jsonb_build_object('id', g.id, 'no', g.no, 'name', g.name, 'code', g.code,
        'members', (select count(*) from session_attendance t where t.session_id = s.id and t.group_id = g.id and t.present),
        'joined', sg.joined_at is not null,
        'online', coalesce(sg.last_seen > now() - interval '75 seconds', false),
        'idle', coalesce(sg.current_game_id is not null and sg.last_activity < now() - interval '3 minutes', false),
        'current_game_id', sg.current_game_id, 'answered', sg.answered, 'help_at', sg.help_requested_at,
        'score', k.score, 'max', k.max_score, 'duration', k.duration, 'done', k.done, 'rank', k.rank,
        'next_no', _next_checkpoint(s.id, g.id),
        'attempts', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'game_id', a.game_id, 'started_at', a.started_at,
            'submitted_at', a.submitted_at, 'score', a.score, 'max', a.max_score, 'correct', a.correct, 'total', a.total,
            'duration', a.duration_sec, 'late', a.late)) from attempts a where a.session_id = s.id and a.group_id = g.id), '[]')
      ) order by g.no)
      from session_groups sg join groups g on g.id = sg.group_id join _ranking(s.id) k on k.group_id = g.id
      where sg.session_id = s.id),
    'questions', _question_stats(null, s.id));
end $$;

-- Statistik setiap soalan: berapa kumpulan menjawab betul.
create function public._question_stats(p_class uuid, p_session uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('label', label, 'part', part, 'answer', answer, 'game', game, 'no', no,
    'correct', correct, 'total', total) order by (total - correct)::numeric / total desc, total desc, no, label), '[]')
  from (
    select max(r ->> 'label') as label, max(r ->> 'part') as part, max(r ->> 'answer') as answer, max(g.title) as game, max(c.no) as no,
      count(*) filter (where (r ->> 'correct')::boolean) as correct, count(*) as total
    from attempts a join sessions s on s.id = a.session_id join games g on g.id = a.game_id
    join checkpoints c on c.id = a.checkpoint_id cross join lateral jsonb_array_elements(a.results) r
    where a.submitted_at is not null and coalesce(r ->> 'part', '') <> 'silap'
      and (p_session is null or s.id = p_session) and (p_class is null or s.class_id = p_class)
    group by a.game_id, r ->> 'id', r ->> 'label') q
$$;

create function public.t_resolve_help(p_session uuid, p_group uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  update session_groups set help_requested_at = null where session_id = p_session and group_id = p_group;
end $$;

create function public.t_reset_attempt(p_attempt uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform _need_teacher();
  if exists (select 1 from attempts a join sessions s on s.id = a.session_id where a.id = p_attempt and s.ended_at is not null) then
    raise exception 'Game hanya boleh direset semasa sesi berjalan.';
  end if;
  update session_groups sg set current_game_id = null, answered = 0 from attempts a
  where a.id = p_attempt and sg.session_id = a.session_id and sg.group_id = a.group_id and sg.current_game_id = a.game_id;
  delete from attempts where id = p_attempt;
end $$;

create function public.t_report(p_class uuid, p_session uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform _need_teacher();
  return jsonb_build_object(
    'class_name', (select name from classes where id = p_class),
    'groups', (select jsonb_agg(jsonb_build_object('id', id, 'no', no, 'name', name) order by no) from groups where class_id = p_class),
    'checkpoints', (select jsonb_agg(jsonb_build_object('no', no, 'title', title) order by no) from checkpoints),
    'sessions', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'started_at', s.started_at, 'ended_at', s.ended_at,
        'ranking', (select jsonb_agg(to_jsonb(k)) from _ranking(s.id) k)) order by s.started_at)
      from sessions s where s.class_id = p_class), '[]'),
    'attempts', coalesce((select jsonb_agg(jsonb_build_object('session_id', a.session_id, 'group_id', a.group_id, 'no', c.no,
        'game', g.title, 'score', a.score, 'max', a.max_score, 'correct', a.correct, 'total', a.total,
        'duration', a.duration_sec, 'late', a.late))
      from attempts a join sessions s on s.id = a.session_id join checkpoints c on c.id = a.checkpoint_id join games g on g.id = a.game_id
      where s.class_id = p_class and a.submitted_at is not null), '[]'),
    'attendance', coalesce((select jsonb_agg(jsonb_build_object('session_id', t.session_id, 'group_id', t.group_id,
        'name', t.name, 'present', t.present) order by t.name)
      from session_attendance t join sessions s on s.id = t.session_id where s.class_id = p_class), '[]'),
    'questions', _question_stats(p_class, p_session));
end $$;

-- Jalankan dalam SQL Editor sahaja: select public.add_teacher('guru@contoh.com');
create function public.add_teacher(p_email text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from auth.users where lower(email) = lower(trim(p_email));
  if v is null then return 'Pengguna tidak dijumpai. Cipta pengguna dalam Authentication > Users dahulu.'; end if;
  insert into teachers (user_id) values (v) on conflict do nothing;
  return 'Siap. ' || p_email || ' kini akaun guru.';
end $$;

-- ---------------------------------------------------------------------------
-- Keselamatan
-- ---------------------------------------------------------------------------

do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public' and tablename in
    ('teachers','classes','groups','students','games','checkpoints','sessions','session_games','session_groups',
     'session_attendance','checkpoint_visits','attempts','group_tokens','login_failures') loop
    execute format('alter table public.%I enable row level security', r.tablename);
    execute format('revoke all on public.%I from anon, authenticated', r.tablename);
  end loop;
  for r in select p.oid::regprocedure as f, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname ~ '^(g|t)_' or p.proname ~ '^_' or p.proname in ('is_teacher', 'add_teacher')) loop
    execute format('revoke all on function %s from public, anon, authenticated', r.f);
    if r.proname ~ '^g_' then execute format('grant execute on function %s to anon, authenticated', r.f); end if;
    if r.proname ~ '^t_' or r.proname = 'is_teacher' then execute format('grant execute on function %s to authenticated', r.f); end if;
  end loop;
end $$;

-- Live Dashboard mendengar perubahan pada tiga jadual ini. Hanya guru boleh membacanya.
grant select on public.attempts, public.session_groups, public.sessions to authenticated;
create policy guru_baca on public.attempts for select to authenticated using ((select public.is_teacher()));
create policy guru_baca on public.session_groups for select to authenticated using ((select public.is_teacher()));
create policy guru_baca on public.sessions for select to authenticated using ((select public.is_teacher()));

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.attempts, public.session_groups, public.sessions;
  end if;
end $$;

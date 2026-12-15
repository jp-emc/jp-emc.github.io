-- ============================================================
-- VNJP LMS — Supabase schema
-- Chạy TOÀN BỘ file này trong Supabase → SQL Editor → Run
-- (gói Free, ~30 người học)
-- ============================================================
create extension if not exists pgcrypto;

-- ===================== CLASSES (khoá học) =====================
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,                       -- 'N4', 'N5'
  textbook text not null default 'Minna no Nihongo',
  current_lesson int not null default 0,
  created_at timestamptz not null default now()
);

-- ===================== PROFILES (người dùng) =====================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  role text not null default 'student'
    check (role in ('student','teacher','admin')),
  status text not null default 'pending'
    check (status in ('pending','active','rejected')),
  class_id uuid references public.classes(id),
  created_at timestamptz not null default now()
);

-- ---------- helper functions (security definer, không đệ quy RLS) ----------
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.am_active() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select status = 'active' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role in ('teacher','admin') and status = 'active'
    from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'admin' and status = 'active'
    from public.profiles where id = auth.uid()), false) $$;

-- ---------- user đăng ký xong → tự tạo profile ----------
-- Người đăng ký ĐẦU TIÊN tự động thành admin (đã active).
-- Các user sau là student + pending, chờ admin duyệt & gán lớp.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(*) into n from public.profiles where role = 'admin';
  insert into public.profiles (id, email, full_name, role, status)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'full_name', ''),
          case when n = 0 then 'admin' else 'student' end,
          case when n = 0 then 'active' else 'pending' end);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===================== LESSONS (bài trong giáo trình) =====================
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  number int not null check (number between 1 and 50),
  title text not null default '',
  summary text not null default '',
  grammar text[] not null default '{}',   -- các điểm ngữ pháp (tiếng Việt)
  kanji text[] not null default '{}',     -- vd: '日（にち）— ngày'
  unique (class_id, number)
);

-- ===================== SESSIONS (buổi học) =====================
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  session_no int not null default 1 check (session_no in (1,2)), -- 1: NP-Kanji, 2: nghe-đọc
  starts_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled','done','canceled')),
  note text not null default '',
  created_at timestamptz not null default now()
);

-- ===================== MATERIALS (slide/handout trên Drive) =====================
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  kind text not null default 'other' check (kind in
    ('slide_tv','slide_grammar','slide_kanji','handout','audio','book','other')),
  title text not null,
  url text not null default '',
  how_to text not null default '',        -- cách học
  image_url text not null default '',     -- ảnh sách
  created_at timestamptz not null default now()
);

-- ===================== EXERCISES (kho bài tập theo bài Minna) =====================
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  kind text not null check (kind in
    ('vocab','renshuu','kanji','mondai','fukushuu','listening','reading')),
  session_no int not null default 1 check (session_no in (1,2)),
  prompt text not null,                   -- câu hỏi / từ
  furigana text not null default '',
  kanji text not null default '',
  meaning text not null default '',
  example text not null default '',       -- ví dụ thực tế
  image_url text not null default '',     -- emoji hoặc URL ảnh minh hoạ
  choices jsonb not null default '[]',    -- ['A…','B…','C…','D…']
  answer text not null default '',        -- 'A'
  pairs jsonb,                            -- ghép thẻ: [{r:'にほん', k:'日本'}]
  script text not null default '',        -- script bài nghe
  passage text not null default '',       -- đoạn đọc hiểu
  explanation text not null default '',
  audio_text text not null default '',    -- text phát âm (TTS)
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

-- ===================== ASSIGNMENTS (BTVN / bài trên lớp) =====================
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  title text not null,
  kind text not null default 'btvn' check (kind in ('btvn','classroom')),
  exercise_ids jsonb not null default '[]',
  due_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ===================== ATTEMPTS (bài làm của học viên) =====================
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  assignment_id uuid references public.assignments(id) on delete cascade,
  answer text not null default '',
  is_correct boolean,
  mode text not null default 'btvn' check (mode in ('btvn','classroom')),
  submitted_at timestamptz not null default now()
);
create unique index if not exists attempts_uq
  on public.attempts(student_id, exercise_id,
    coalesce(assignment_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- ===================== LIVE ROOMS (luyện tập Kahoot-style) =====================
create table if not exists public.live_rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null default '',
  exercise_ids jsonb not null default '[]',
  status text not null default 'open' check (status in ('open','live','closed')),
  current_index int not null default 0,
  revealed boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.live_answers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.live_rooms(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null default '',
  is_correct boolean,
  submitted_at timestamptz not null default now(),
  unique (room_id, exercise_id, student_id)
);

-- ===================== FLASHCARD PROGRESS =====================
create table if not exists public.card_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  status text not null default 'new' check (status in ('new','learning','known')),
  review_count int not null default 0,
  last_reviewed timestamptz,
  primary key (student_id, exercise_id)
);

-- ===================== STUDY LOGS (giờ học ngày/tuần/tháng + streak) =====================
create table if not exists public.study_logs (
  student_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  minutes int not null default 0,
  primary key (student_id, day)
);

-- ===================== SAVED WORDS (từ đã lưu khi tra từ) =====================
create table if not exists public.saved_words (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  word text not null,
  reading text not null default '',
  meaning text not null default '',
  lesson_id uuid references public.lessons(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (student_id, word)
);

-- ===================== GRAMMAR MISTAKES (NP sai → cần nhớ) =====================
create table if not exists public.grammar_mistakes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  grammar_point text not null,
  wrong_count int not null default 1,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (student_id, grammar_point)
);

-- ===================== ATTENDANCE (điểm danh) =====================
create table if not exists public.attendance (
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'present' check (status in ('present','absent','late')),
  primary key (session_id, student_id)
);

-- ===================== TEACHER NOTES (ghi chú về học viên) =====================
create table if not exists public.teacher_notes (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.sessions(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  note text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ===================== NOTIFICATIONS (nhắc nhở) =====================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references public.classes(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.classes           enable row level security;
alter table public.profiles          enable row level security;
alter table public.lessons           enable row level security;
alter table public.sessions          enable row level security;
alter table public.materials         enable row level security;
alter table public.exercises         enable row level security;
alter table public.assignments       enable row level security;
alter table public.attempts          enable row level security;
alter table public.live_rooms        enable row level security;
alter table public.live_answers      enable row level security;
alter table public.card_progress     enable row level security;
alter table public.study_logs        enable row level security;
alter table public.saved_words       enable row level security;
alter table public.grammar_mistakes  enable row level security;
alter table public.attendance        enable row level security;
alter table public.teacher_notes     enable row level security;
alter table public.notifications     enable row level security;

-- ---------- profiles ----------
create policy "profiles_select" on public.profiles
  for select to authenticated using (true);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select public.my_role())
  );
create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- classes ----------
create policy "classes_read" on public.classes
  for select to authenticated using (true);
create policy "classes_write" on public.classes
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------- nội dung học (chỉ user active mới đọc được) ----------
create policy "lessons_read" on public.lessons
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "lessons_write" on public.lessons
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "sessions_read" on public.sessions
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "sessions_write" on public.sessions
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "materials_read" on public.materials
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "materials_write" on public.materials
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "exercises_read" on public.exercises
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "exercises_write" on public.exercises
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "assignments_read" on public.assignments
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "assignments_write" on public.assignments
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------- attempts ----------
create policy "attempts_select" on public.attempts
  for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
create policy "attempts_insert" on public.attempts
  for insert to authenticated
  with check (student_id = auth.uid() and public.am_active());
create policy "attempts_write" on public.attempts
  for update to authenticated
  using (student_id = auth.uid() or public.is_staff())
  with check (student_id = auth.uid() or public.is_staff());
create policy "attempts_delete" on public.attempts
  for delete to authenticated
  using (student_id = auth.uid() or public.is_staff());

-- ---------- live rooms ----------
create policy "rooms_read" on public.live_rooms
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "rooms_write" on public.live_rooms
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "live_answers_read" on public.live_answers
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "live_answers_insert" on public.live_answers
  for insert to authenticated
  with check (student_id = auth.uid() and public.am_active());
create policy "live_answers_write" on public.live_answers
  for update to authenticated
  using (student_id = auth.uid() or public.is_staff())
  with check (student_id = auth.uid() or public.is_staff());

-- ---------- card progress ----------
create policy "card_progress_select" on public.card_progress
  for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
create policy "card_progress_write" on public.card_progress
  for all to authenticated
  using (student_id = auth.uid() or public.is_staff())
  with check (student_id = auth.uid() or public.is_staff());

-- ---------- study logs (đọc công khai trong club cho bảng xếp hạng) ----------
create policy "study_logs_read" on public.study_logs
  for select to authenticated using (public.am_active() or public.is_staff());
create policy "study_logs_write" on public.study_logs
  for all to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.am_active());

-- ---------- saved words ----------
create policy "saved_words_select" on public.saved_words
  for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
create policy "saved_words_write" on public.saved_words
  for all to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.am_active());

-- ---------- grammar mistakes ----------
create policy "grammar_mistakes_select" on public.grammar_mistakes
  for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
create policy "grammar_mistakes_write" on public.grammar_mistakes
  for all to authenticated
  using (student_id = auth.uid() or public.is_staff())
  with check (student_id = auth.uid() or public.is_staff());

-- ---------- attendance ----------
create policy "attendance_select" on public.attendance
  for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
create policy "attendance_write" on public.attendance
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- ---------- teacher notes (riêng giáo viên) ----------
create policy "teacher_notes_staff" on public.teacher_notes
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------- notifications ----------
create policy "notifications_read" on public.notifications
  for select to authenticated
  using (student_id = auth.uid()
      or class_id in (select class_id from public.profiles where id = auth.uid())
      or public.is_staff());
create policy "notifications_write" on public.notifications
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "notifications_markread" on public.notifications
  for update to authenticated
  using (student_id = auth.uid() or public.is_staff())
  with check (student_id = auth.uid() or public.is_staff());

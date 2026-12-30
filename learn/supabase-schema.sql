-- =========================================================
-- THE FIRST 통합 학습관 · Supabase 스키마 (v1)
-- 사용법: Supabase 프로젝트 → SQL Editor → 이 파일 전체를 붙여넣고 실행
--        그 다음 learn/supabase-config.js 에 project URL / anon key 입력
-- 테이블 6종: classes · students · assignments · submissions · wrong_notes · streak_logs
-- 각 행은 id + data(jsonb) 구조입니다. (앱이 읽고 쓰는 레코드 전체를 data에 보관)
-- =========================================================

-- 1) 반
create table if not exists public.classes (
  id text primary key,
  name text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2) 재원생 (pin은 체험용 4자리 — 실서비스 전환 시 Auth 계정으로 대체 권장)
create table if not exists public.students (
  id text primary key,
  class_name text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 3) 숙제 출제 (학생 1명 × 단위과제 1건)
create table if not exists public.assignments (
  id text primary key,
  student_id text,
  series text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists assignments_student_idx on public.assignments (student_id);
create index if not exists assignments_series_idx on public.assignments (series);

-- 4) 제출/진도 (5단계 루프 상태: 영상·단어카드·워크북·테스트·오답노트)
create table if not exists public.submissions (
  id text primary key,               -- studentId__assignmentId
  student_id text,
  assignment_id text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists submissions_student_idx on public.submissions (student_id);
create index if not exists submissions_assignment_idx on public.submissions (assignment_id);

-- 5) 오답 노트 (틀린 문제 자동 수집 · 리마스터)
create table if not exists public.wrong_notes (
  id text primary key,
  student_id text,
  assignment_id text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists wrong_notes_student_idx on public.wrong_notes (student_id);

-- 6) 연속 학습 · XP 로그 (하루 1행)
create table if not exists public.streak_logs (
  id text primary key,               -- studentId__YYYY-MM-DD
  student_id text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists streak_logs_student_idx on public.streak_logs (student_id);

-- ---------------------------------------------------------
-- RLS: 재원생 폐쇄형 1단계용 정책 (anon key로 학원 학습관 읽기/쓰기 허용)
-- ※ 외부 공개·유료 구독 단계에서는 Supabase Auth + academy_id 기반 정책으로 교체하세요.
-- ---------------------------------------------------------
alter table public.classes      enable row level security;
alter table public.students     enable row level security;
alter table public.assignments  enable row level security;
alter table public.submissions  enable row level security;
alter table public.wrong_notes  enable row level security;
alter table public.streak_logs  enable row level security;

do $$
declare t text;
begin
  foreach t in array array['classes','students','assignments','submissions','wrong_notes','streak_logs'] loop
    execute format('drop policy if exists "learn_hub_select" on public.%I', t);
    execute format('drop policy if exists "learn_hub_insert" on public.%I', t);
    execute format('drop policy if exists "learn_hub_update" on public.%I', t);
    execute format('drop policy if exists "learn_hub_delete" on public.%I', t);
    execute format('create policy "learn_hub_select" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "learn_hub_insert" on public.%I for insert to anon, authenticated with check (true)', t);
    execute format('create policy "learn_hub_update" on public.%I for update to anon, authenticated using (true) with check (true)', t);
    execute format('create policy "learn_hub_delete" on public.%I for delete to anon, authenticated using (true)', t);
  end loop;
end $$;

-- ---------------------------------------------------------
-- 유용한 조회 예시
-- ---------------------------------------------------------
-- 반별 재시험 대기 학생:
-- select a.student_id, a.data->>'title' as title, s.data->'quiz'->>'score' as score
-- from public.submissions s join public.assignments a on a.id = s.assignment_id
-- where (s.data->>'retestLocked')::boolean = true;

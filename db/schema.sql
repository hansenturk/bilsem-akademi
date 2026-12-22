-- BİLSEM Akademi veritabanı (PostgreSQL 15+). Yinelenerek çalıştırılabilir.
-- Uygulama istekleri "app_user" rolüyle ve app.user_id ayarıyla çalışır; satır düzeyi güvenlik (RLS) her tabloda açıktır.
do $$ begin if not exists (select 1 from pg_roles where rolname = 'app_user') then create role app_user nologin; end if; end $$;
do $$ begin execute format('grant app_user to %I', current_user); exception when others then null; end $$;

create table if not exists users (id text primary key, role text not null check (role in ('student','parent','teacher','admin')), display_name text not null check (length(display_name) between 1 and 80), email text, username text, status text not null default 'active' check (status in ('active','suspended')), created_at timestamptz not null default now());
create unique index if not exists users_email_uq on users (lower(email)) where email is not null;
create unique index if not exists users_username_uq on users (username) where username is not null;
-- Parola özetleri ve oturumlar uygulama rolüne tamamen kapalıdır.
create table if not exists credentials (user_id text primary key references users on delete cascade, salt text not null, hash text not null, failed int not null default 0, locked_until timestamptz);
create table if not exists sessions (token_hash text primary key, user_id text not null references users on delete cascade, expires_at timestamptz not null, created_at timestamptz not null default now());
create index if not exists sessions_user on sessions (user_id);
create table if not exists student_profiles (id text primary key references users on delete cascade, grade int not null check (grade between 1 and 4), avatar jsonb not null, daily_goal_min int not null default 20 check (daily_goal_min between 5 and 120), settings jsonb not null default '{}', consent_ok boolean not null default false, created_at timestamptz not null default now());
create table if not exists parent_student_relations (id text primary key, parent_id text not null references users on delete cascade, student_id text not null references users on delete cascade, unique (parent_id, student_id));
create index if not exists psr_student on parent_student_relations (student_id);
create table if not exists teacher_profiles (id text primary key references users on delete cascade, school_name text not null default '' check (length(school_name) <= 120));
create table if not exists classrooms (id text primary key, teacher_id text not null references users on delete cascade, name text not null check (length(name) between 1 and 60), grade int not null check (grade between 1 and 4), join_code text not null unique, created_at timestamptz not null default now());
create index if not exists classrooms_teacher on classrooms (teacher_id);
create table if not exists classroom_students (id text primary key, classroom_id text not null references classrooms on delete cascade, student_id text not null references users on delete cascade, unique (classroom_id, student_id));
create index if not exists cs_student on classroom_students (student_id);

create table if not exists categories (id text primary key, name text not null, active boolean not null default true, sort int not null default 0);
create table if not exists skills (id text primary key, category_id text not null references categories, name text not null, grades int[] not null);
create table if not exists question_templates (id text primary key references skills, type text not null, exam_ready boolean not null default true);
create table if not exists learning_modules (id text primary key, category_id text not null references categories, chapter int not null, stage int not null, name text not null, unique (category_id, chapter, stage));
create table if not exists achievements (id text primary key, name text not null, description text not null, goal int not null);
create table if not exists questions (id text primary key check (id like 'e:%'), grade int not null check (grade between 1 and 4), category_id text not null references categories, type text not null, level int not null check (level between 1 and 10), content jsonb not null, status text not null check (status in ('taslak','incelemede','yayinda','arsiv')), created_by text references users on delete set null, created_at timestamptz not null default now());
create index if not exists questions_pick on questions (status, grade, category_id);

create table if not exists question_attempts (id text primary key, student_id text not null references users on delete cascade, question_id text not null, skill_id text not null references skills, category_id text not null references categories, grade int not null, level int not null check (level between 1 and 10), context text not null check (context in ('practice','lesson','exam','game','daily','assignment')), session_id text, response jsonb, correct boolean not null, hints int not null default 0 check (hints between 0 and 50), ms int not null check (ms between 0 and 600000), xp int not null check (xp between 0 and 40), created_at timestamptz not null);
create index if not exists qa_student_time on question_attempts (student_id, created_at desc);
create index if not exists qa_session on question_attempts (session_id);
create table if not exists module_progress (id text primary key, student_id text not null references users on delete cascade, category_id text not null references categories, stage int not null check (stage between 0 and 12), stars jsonb not null, updated_at timestamptz not null, unique (student_id, category_id));
create table if not exists assignments (id text primary key, teacher_id text not null references users on delete cascade, classroom_id text references classrooms on delete cascade, student_id text references users on delete cascade, title text not null check (length(title) between 1 and 120), category_id text references categories, skill_id text references skills, level int check (level between 1 and 10), question_count int not null check (question_count between 1 and 60), exam_id text, due_at timestamptz, created_at timestamptz not null default now(), check (classroom_id is not null or student_id is not null));
create index if not exists assignments_class on assignments (classroom_id); create index if not exists assignments_student on assignments (student_id); create index if not exists assignments_teacher on assignments (teacher_id);
create table if not exists practice_sessions (id text primary key, student_id text not null references users on delete cascade, kind text not null, category_id text references categories, game_id text, assignment_id text references assignments on delete set null, total int not null check (total between 0 and 100), correct int not null check (correct between 0 and total), stars int not null check (stars between 0 and 3), ms int not null check (ms >= 0), finished_at timestamptz not null);
create index if not exists ps_student on practice_sessions (student_id, finished_at desc);
create table if not exists exams (id text primary key, title text not null check (length(title) between 1 and 120), kind text not null, grade int not null check (grade between 1 and 4), question_count int not null check (question_count between 1 and 60), minutes int not null check (minutes between 1 and 180), categories jsonb not null default '[]', level int, created_by text references users on delete cascade, classroom_id text references classrooms on delete cascade, status text not null check (status in ('taslak','yayinda','arsiv')), created_at timestamptz not null default now());
do $$ begin alter table assignments add constraint assignments_exam_fk foreign key (exam_id) references exams on delete cascade; exception when duplicate_object then null; end $$;
create table if not exists exam_questions (id text primary key, exam_id text not null references exams on delete cascade, position int not null, question_id text not null, unique (exam_id, position));
create table if not exists exam_attempts (id text primary key, exam_id text references exams on delete set null, student_id text not null references users on delete cascade, title text not null, kind text not null, question_ids jsonb not null, status text not null check (status in ('suruyor','bitti')), timed boolean not null, started_at timestamptz not null, ends_at timestamptz, finished_at timestamptz, ms int not null default 0);
create index if not exists ea_student on exam_attempts (student_id, started_at desc);
create table if not exists exam_answers (id text primary key, attempt_id text not null references exam_attempts on delete cascade, student_id text not null references users on delete cascade, question_id text not null, position int not null check (position between 0 and 59), response jsonb, correct boolean not null, ms int not null check (ms >= 0), unique (attempt_id, position));
create table if not exists skill_mastery (id text primary key, student_id text not null references users on delete cascade, skill_id text not null references skills, level int not null check (level between 1 and 10), recent jsonb not null, attempts int not null, correct int not null, hints int not null, total_ms double precision not null, suggest_lesson boolean not null, updated_at timestamptz not null, unique (student_id, skill_id));
create table if not exists student_achievements (id text primary key, student_id text not null references users on delete cascade, achievement_id text not null references achievements, earned_at timestamptz not null, unique (student_id, achievement_id));
create table if not exists daily_tasks (id text primary key, student_id text not null references users on delete cascade, day text not null check (day ~ '^\d{4}-\d{2}-\d{2}$'), task_key text not null, xp int not null check (xp between 0 and 60), done_at timestamptz not null, unique (student_id, day, task_key));
create table if not exists portfolio_items (id text primary key, student_id text not null references users on delete cascade, question_id text not null, prompt text not null, drawing jsonb not null, note text, created_at timestamptz not null);
create index if not exists portfolio_student on portfolio_items (student_id);

create table if not exists subscriptions (id text primary key, owner_id text not null references users on delete cascade, plan text not null check (plan in ('ucretsiz','premium','kurumsal')), status text not null check (status in ('aktif','bitti')), seats int not null default 0 check (seats >= 0), license_key text, provider text not null, starts_at timestamptz not null, ends_at timestamptz);
create index if not exists subs_owner on subscriptions (owner_id, status);
create table if not exists activity_logs (id text primary key, actor_id text not null, student_id text, action text not null, detail text not null default '', created_at timestamptz not null default now());
create table if not exists content_reports (id text primary key, reporter_id text not null references users on delete cascade, question_id text not null, reason text not null check (length(reason) <= 200), status text not null default 'acik' check (status in ('acik','cozuldu')), created_at timestamptz not null default now());
create table if not exists consent_records (id text primary key, student_id text not null references users on delete cascade, given_by text not null, kind text not null, version text not null, granted boolean not null, created_at timestamptz not null default now());
create table if not exists platform_settings (id text primary key, value jsonb not null);
create table if not exists announcements (id text primary key, audience text not null check (audience in ('herkes','student','parent','teacher','admin')), title text not null check (length(title) <= 80), body text not null check (length(body) <= 300), active boolean not null default true, created_at timestamptz not null default now());
create table if not exists deletion_requests (id text primary key, requester_id text not null references users on delete cascade, student_id text, status text not null default 'bekliyor' check (status in ('bekliyor','tamamlandi')), created_at timestamptz not null default now());

-- ---------- Yetki işlevleri (tablo sahibi olarak çalışır, politika döngüsü oluşmaz) ----------
create or replace function app_uid() returns text language sql stable as $$ select nullif(current_setting('app.user_id', true), '') $$;
create or replace function app_role() returns text language sql stable security definer set search_path = public as $$ select role from users where id = app_uid() and status = 'active' $$;
create or replace function is_parent_of(s text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from parent_student_relations where parent_id = app_uid() and student_id = s) $$;
create or replace function is_teacher_of(s text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from classroom_students cs join classrooms c on c.id = cs.classroom_id where c.teacher_id = app_uid() and cs.student_id = s) $$;
create or replace function owns_class(c text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from classrooms where id = c and teacher_id = app_uid()) $$;
create or replace function in_class(c text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from classroom_students cs where cs.classroom_id = c and (cs.student_id = app_uid() or is_parent_of(cs.student_id))) $$;
create or replace function can_view(s text) returns boolean language sql stable security definer set search_path = public as $$ select app_role() is not null and (s = app_uid() or app_role() = 'admin' or is_parent_of(s) or is_teacher_of(s)) $$;
create or replace function my_owner(o text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from parent_student_relations where student_id = app_uid() and parent_id = o) or exists (select 1 from classroom_students cs join classrooms c on c.id = cs.classroom_id where cs.student_id = app_uid() and c.teacher_id = o) $$;
create or replace function sees_exam(e text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from exams x where x.id = e and (x.created_by = app_uid() or app_role() = 'admin' or (x.status = 'yayinda' and (case when x.classroom_id is null then x.grade = (select grade from student_profiles where id = app_uid()) else in_class(x.classroom_id) end or exists (select 1 from assignments a where a.exam_id = x.id and a.student_id = app_uid()))))) $$;
create or replace function owns_exam(e text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from exams where id = e and created_by = app_uid()) $$;

grant usage on schema public to app_user;
do $$ declare t text; begin
  foreach t in array array['users','student_profiles','parent_student_relations','teacher_profiles','classrooms','classroom_students','categories','questions','question_attempts','module_progress','practice_sessions','exams','exam_questions','exam_attempts','exam_answers','skill_mastery','student_achievements','daily_tasks','assignments','subscriptions','activity_logs','content_reports','consent_records','platform_settings','portfolio_items','announcements','deletion_requests','skills','question_templates','learning_modules','achievements'] loop
    execute format('alter table %I enable row level security', t); execute format('grant select, insert, update, delete on %I to app_user', t);
  end loop;
  foreach t in array array['credentials','sessions'] loop execute format('alter table %I enable row level security', t); execute format('revoke all on %I from app_user', t); end loop;
  for t in select format('drop policy %I on %I', policyname, tablename) from pg_policies where schemaname = 'public' loop execute t; end loop;
  -- Öğrenci çalışma verileri: görme yetkisi olan okur, yalnızca öğrencinin kendisi yazar
  foreach t in array array['question_attempts','module_progress','practice_sessions','exam_attempts','exam_answers','student_achievements','daily_tasks','portfolio_items'] loop
    execute format('create policy oku on %I for select to app_user using (can_view(student_id))', t);
    execute format('create policy ekle on %I for insert to app_user with check (student_id = app_uid() and app_role() = ''student'')', t);
  end loop;
  foreach t in array array['module_progress','practice_sessions','exam_attempts','exam_answers'] loop execute format('create policy degistir on %I for update to app_user using (student_id = app_uid()) with check (student_id = app_uid())', t); end loop;
  -- Herkese okunur, yönetici yazar
  foreach t in array array['categories','platform_settings','skills','question_templates','learning_modules','achievements'] loop
    execute format('create policy oku on %I for select to app_user using (true)', t); execute format('create policy yonet on %I for all to app_user using (app_role() = ''admin'') with check (app_role() = ''admin'')', t);
  end loop;
end $$;
create policy sil on portfolio_items for delete to app_user using (student_id = app_uid());
create policy oku on skill_mastery for select to app_user using (can_view(student_id)); -- yazma yalnızca sunucuda
create policy oku on users for select to app_user using (can_view(id));
create policy yonet on users for update to app_user using (app_role() = 'admin') with check (app_role() = 'admin');
create policy oku on student_profiles for select to app_user using (can_view(id));
create policy degistir on student_profiles for update to app_user using (id = app_uid() or is_parent_of(id) or app_role() = 'admin') with check (id = app_uid() or is_parent_of(id) or app_role() = 'admin');
create policy oku on parent_student_relations for select to app_user using (parent_id = app_uid() or student_id = app_uid() or app_role() = 'admin');
create policy oku on teacher_profiles for select to app_user using (id = app_uid() or app_role() = 'admin');
create policy yaz on teacher_profiles for all to app_user using (id = app_uid() and app_role() = 'teacher') with check (id = app_uid() and app_role() = 'teacher');
create policy oku on classrooms for select to app_user using (teacher_id = app_uid() or in_class(id) or app_role() = 'admin');
create policy yaz on classrooms for all to app_user using (teacher_id = app_uid() and app_role() = 'teacher') with check (teacher_id = app_uid() and app_role() = 'teacher');
create policy oku on classroom_students for select to app_user using (owns_class(classroom_id) or student_id = app_uid() or is_parent_of(student_id) or app_role() = 'admin');
create policy sil on classroom_students for delete to app_user using (owns_class(classroom_id) or app_role() = 'admin'); -- ekleme yalnızca denetlenen uç noktalarla
create policy oku on questions for select to app_user using (status in ('yayinda','arsiv') or app_role() = 'admin'); -- arşiv: eski sınavlar incelenebilsin
create policy yonet on questions for all to app_user using (app_role() = 'admin') with check (app_role() = 'admin');
create policy oku on assignments for select to app_user using (teacher_id = app_uid() or student_id = app_uid() or is_parent_of(student_id) or in_class(classroom_id) or app_role() = 'admin');
create policy yaz on assignments for all to app_user using (teacher_id = app_uid()) with check (teacher_id = app_uid() and app_role() = 'teacher' and (classroom_id is null or owns_class(classroom_id)) and (student_id is null or is_teacher_of(student_id)) and (exam_id is null or owns_exam(exam_id)));
create policy oku on exams for select to app_user using (created_by = app_uid() or sees_exam(id));
create policy yaz on exams for all to app_user using (created_by = app_uid()) with check (created_by = app_uid() and (app_role() = 'admin' or (app_role() = 'teacher' and owns_class(classroom_id))));
create policy oku on exam_questions for select to app_user using (sees_exam(exam_id));
create policy yaz on exam_questions for all to app_user using (owns_exam(exam_id)) with check (owns_exam(exam_id));
create policy oku on subscriptions for select to app_user using (owner_id = app_uid() or my_owner(owner_id) or app_role() = 'admin');
create policy yonet on subscriptions for all to app_user using (app_role() = 'admin') with check (app_role() = 'admin');
create policy oku on activity_logs for select to app_user using (app_role() = 'admin');
create policy ekle on content_reports for insert to app_user with check (reporter_id = app_uid());
create policy oku on content_reports for select to app_user using (reporter_id = app_uid() or app_role() = 'admin');
create policy yonet on content_reports for update to app_user using (app_role() = 'admin');
create policy oku on consent_records for select to app_user using (can_view(student_id) or given_by = app_uid());
create policy oku on announcements for select to app_user using (app_role() = 'admin' or (active and audience in ('herkes', app_role())));
create policy yonet on announcements for all to app_user using (app_role() = 'admin') with check (app_role() = 'admin');
create policy ekle on deletion_requests for insert to app_user with check (requester_id = app_uid());
create policy oku on deletion_requests for select to app_user using (requester_id = app_uid() or app_role() = 'admin');
create policy yonet on deletion_requests for update to app_user using (app_role() = 'admin');

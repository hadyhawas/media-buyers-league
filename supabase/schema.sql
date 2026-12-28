-- ============================================================================
-- دوري الميديا بايرز | Premier League Media Buyers — فريق كنوز
-- قاعدة بيانات Supabase + سياسات الحماية Row Level Security (RLS)
--
-- قواعد الأمان:
-- 1. جدول seasons_private: خاص بهادي فقط (hady0mb@gmail.com) قراءة وكتابة.
--    يحتوي على المسودات والملاحظات الخاصة وتفاصيل المتابعة.
-- 2. جدول leaderboard_public: قراءة عامة للجميع بدون تسجيل دخول،
--    وكتابة محصورة بحساب hady0mb@gmail.com فقط بعد تنقية البيانات الخاصة.
-- ============================================================================

create table if not exists public.leaderboard_public (
  month_key text primary key check (month_key ~ '^\d{4}-\d{2}$'),
  status text not null default 'published' check (status in ('published', 'awaiting', 'upcoming')),
  payload jsonb not null,
  published_at timestamptz default now()
);

create table if not exists public.seasons_private (
  month_key text primary key check (month_key ~ '^\d{4}-\d{2}$'),
  status text not null default 'awaiting' check (status in ('published', 'awaiting', 'upcoming')),
  payload jsonb not null,
  updated_at timestamptz default now()
);

alter table public.leaderboard_public enable row level security;
alter table public.seasons_private enable row level security;

-- دالة مساعدة تتحقق أن المستخدم المسجّل هو إيميل هادي المعتمد فقط
create or replace function public.is_konouz_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'hady0mb@gmail.com';
$$;

grant usage on schema public to anon, authenticated;
grant execute on function public.is_konouz_admin() to anon, authenticated;

revoke all on public.leaderboard_public from anon, authenticated;
grant select on public.leaderboard_public to anon, authenticated;
grant insert, update, delete on public.leaderboard_public to authenticated;

revoke all on public.seasons_private from anon, authenticated;
grant select, insert, update, delete on public.seasons_private to authenticated;

-- سياسات جدول الصدارة العامة (leaderboard_public)
drop policy if exists "Public can read published leaderboard" on public.leaderboard_public;
create policy "Public can read published leaderboard"
  on public.leaderboard_public
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin only can insert leaderboard" on public.leaderboard_public;
create policy "Admin only can insert leaderboard"
  on public.leaderboard_public
  for insert
  to authenticated
  with check (public.is_konouz_admin());

drop policy if exists "Admin only can update leaderboard" on public.leaderboard_public;
create policy "Admin only can update leaderboard"
  on public.leaderboard_public
  for update
  to authenticated
  using (public.is_konouz_admin())
  with check (public.is_konouz_admin());

drop policy if exists "Admin only can delete leaderboard" on public.leaderboard_public;
create policy "Admin only can delete leaderboard"
  on public.leaderboard_public
  for delete
  to authenticated
  using (public.is_konouz_admin());

-- سياسات جدول البيانات الخاصة والمسودات (seasons_private) — مغلق تمامًا عن العامة
drop policy if exists "Admin only can read private seasons" on public.seasons_private;
create policy "Admin only can read private seasons"
  on public.seasons_private
  for select
  to authenticated
  using (public.is_konouz_admin());

drop policy if exists "Admin only can insert private seasons" on public.seasons_private;
create policy "Admin only can insert private seasons"
  on public.seasons_private
  for insert
  to authenticated
  with check (public.is_konouz_admin());

drop policy if exists "Admin only can update private seasons" on public.seasons_private;
create policy "Admin only can update private seasons"
  on public.seasons_private
  for update
  to authenticated
  using (public.is_konouz_admin())
  with check (public.is_konouz_admin());

drop policy if exists "Admin only can delete private seasons" on public.seasons_private;
create policy "Admin only can delete private seasons"
  on public.seasons_private
  for delete
  to authenticated
  using (public.is_konouz_admin());

-- ============================================================================
-- البيانات الأولية الرسمية لشهر الإطلاق (أكتوبر 2026) — خالية من أي بيانات خاصة
-- ============================================================================
insert into public.leaderboard_public (month_key, status, payload, published_at)
values (
  '2026-10',
  'published',
  '{
    "monthKey": "2026-10",
    "seasonTitle": "أكتوبر 2026 · شهر الإطلاق",
    "isLaunchMonth": true,
    "status": "published",
    "publishedAt": "2026-10-31T20:00:00Z",
    "players": [
      {"id":"magdy","weeks":{"w1":null,"w2":[6,9,7,7,2,7],"w3":[7,9,8,7,5,7],"w4":[8,10,9,8,7,6]},"clientsCount":13,"eligibleRenewals":5,"successfulRenewals":0,"exceptionalApproved":false,"exceptionalSummary":""},
      {"id":"mona","weeks":{"w1":null,"w2":[9,7,7,7,2,8],"w3":[8,7,8,7,5,7],"w4":[10,7,9,8,7,6]},"clientsCount":13,"eligibleRenewals":5,"successfulRenewals":0,"exceptionalApproved":false,"exceptionalSummary":""},
      {"id":"ali","weeks":{"w1":null,"w2":[6,6,7,8,4,6],"w3":[7,7,8,7,5,8],"w4":[6,7,9,8,8,6]},"clientsCount":4,"eligibleRenewals":0,"successfulRenewals":0,"exceptionalApproved":false,"exceptionalSummary":""},
      {"id":"omar","weeks":{"w1":null,"w2":[6,5,7,7,2,7],"w3":[7,7,8,7,5,8],"w4":[9,7,9,8,7,6]},"clientsCount":7,"eligibleRenewals":2,"successfulRenewals":0,"exceptionalApproved":false,"exceptionalSummary":""},
      {"id":"mostafa","weeks":{"w1":null,"w2":null,"w3":null,"w4":null},"clientsCount":0,"eligibleRenewals":0,"successfulRenewals":0,"exceptionalApproved":false,"exceptionalSummary":""}
    ]
  }'::jsonb,
  '2026-10-31T20:00:00Z'
)
on conflict (month_key) do nothing;

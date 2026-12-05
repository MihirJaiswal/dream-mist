-- Hardening and lighter reads for the website:
-- thumbnails must be Supabase storage urls, published_at is stamped by the database, cards don't read whole maps,
-- small RPCs for the home page and the sitemap, no anonymous listing of uploads, and play counts that can't be spammed.
-- Safe to run more than once.

--====================================================================================================
-- Explore thumbnails: only pictures uploaded to Supabase storage (src/game/cloud.ts upload() → getPublicUrl), or none.
-- The project's own url isn't known here, so any Supabase project is allowed (plus a local `supabase start` for development)

-- Clear thumbnails that don't fit first (the protect_city trigger keeps thumbs unless the transaction is trusted)
do $$
begin
  perform set_config('dreammist.trusted', 'on', true);
  update public.cities
  set thumb = ''
  where thumb is distinct from ''
    and not (char_length(thumb) <= 300 and thumb ~ '^(https://[a-z0-9]+\.supabase\.co|http://(127\.0\.0\.1|localhost):[0-9]+)/storage/v1/object/public/assets/[^\s"''<>()\\]+$');
end;
$$;

alter table public.cities drop constraint if exists cities_thumb_storage;
alter table public.cities add constraint cities_thumb_storage check (
  thumb = '' or (char_length(thumb) <= 300 and thumb ~ '^(https://[a-z0-9]+\.supabase\.co|http://(127\.0\.0\.1|localhost):[0-9]+)/storage/v1/object/public/assets/[^\s"''<>()\\]+$')
);

--====================================================================================================
-- published_at: set by the database when a city is published (or its Explore listing changes), never by clients

revoke update on public.cities from authenticated;
grant update (name, author, width, height, data, published, description, thumb, invite, editors) on public.cities to authenticated;

create or replace function public.stamp_published()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not new.published then
    --Unpublishing keeps the date (Explore only lists published cities); a new city has none
    if tg_op = 'INSERT' then
      new.published_at := null;
    end if;
    return new;
  end if;
  --Publishing, or publishing again with a new description or picture, moves it to the top of Explore
  if tg_op = 'INSERT' or old.published is distinct from true or new.description is distinct from old.description or new.thumb is distinct from old.thumb then
    new.published_at := now();
  end if;
  return new;
end;
$$;

-- Runs after cities_protect (triggers fire in name order), so a builder's reverted publish doesn't stamp anything
drop trigger if exists cities_published_stamp on public.cities;
create trigger cities_published_stamp before insert or update on public.cities for each row execute function public.stamp_published();

--====================================================================================================
-- Interior and story counts kept next to the map, so cards don't read the whole city (up to 4 MB) to count them

alter table public.cities add column if not exists interiors_count int generated always as (
  case when jsonb_typeof(data -> 'interiors') = 'array' then jsonb_array_length(data -> 'interiors') else 0 end
) stored;
alter table public.cities add column if not exists story_count int generated always as (
  case when jsonb_typeof(data -> 'story') = 'array' then jsonb_array_length(data -> 'story') else 0 end
) stored;

-- Public details of a city (what Explore and share links show): same shape as before
create or replace function public.city_card(c public.cities)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'owner', (select username from public.profiles where id = c.owner),
    'author', c.author,
    'description', c.description,
    'thumb', c.thumb,
    'width', c.width,
    'height', c.height,
    'interiors', coalesce(c.interiors_count, 0),
    'story', coalesce(c.story_count, 0),
    'published', c.published,
    'publishedAt', (extract(epoch from c.published_at) * 1000)::bigint,
    'updated', (extract(epoch from c.updated_at) * 1000)::bigint,
    'plays', c.plays,
    'forks', c.forks,
    'likes', c.likes,
    'mine', c.owner = auth.uid(),
    'forkOf', (select jsonb_build_object('id', f.id, 'name', f.name, 'owner', (select username from public.profiles where id = f.owner)) from public.cities f where f.id = c.fork_of)
  );
$$;

--====================================================================================================
-- Small reads for the website

-- The newest published cities (the landing page shows 3), at most 24
create or replace function public.latest_cities(n int default 3)
returns setof jsonb
language sql
stable
security definer
set search_path = public
as $$
  select public.city_card(c) || jsonb_build_object('liked', exists (select 1 from public.likes l where l.city_id = c.id and l.user_id = auth.uid()))
  from public.cities c
  where c.published
  order by c.published_at desc nulls last
  limit greatest(least(coalesce(n, 3), 24), 0);
$$;

-- Cards of the given published cities (the signed-in home's "Continue playing"), at most 100 ids
create or replace function public.city_cards(ids text[])
returns setof jsonb
language sql
stable
security definer
set search_path = public
as $$
  select public.city_card(c) || jsonb_build_object('liked', exists (select 1 from public.likes l where l.city_id = c.id and l.user_id = auth.uid()))
  from public.cities c
  where c.published and c.id = any ((coalesce(ids, '{}'))[1:100]);
$$;

-- Published cities for the sitemap: only ids and dates, newest first. 5,000 keeps building it well inside a Worker's CPU limit
-- (a sitemap holds up to 50,000 urls; past 5,000 games split it with generateSitemaps)
create or replace function public.sitemap_cities()
returns table (id text, updated_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.updated_at
  from public.cities c
  where c.published
  order by c.published_at desc nulls last
  limit 5000;
$$;

grant execute on function public.latest_cities(int), public.city_cards(text[]), public.sitemap_cities() to anon, authenticated;

--====================================================================================================
-- Uploads: public urls keep working (the bucket is public), but nobody can list other accounts' files

drop policy if exists "Anyone can see uploads" on storage.objects;
drop policy if exists "See your uploads" on storage.objects;
create policy "See your uploads" on storage.objects for select to authenticated using (bucket_id = 'assets' and (storage.foldername(name))[1] = auth.uid()::text);

--====================================================================================================
-- Play counts: one per account (or per network address when signed out) per city per hour

create table if not exists public.recent_plays (
  city_id text not null references public.cities (id) on delete cascade,
  viewer text not null,
  played_at timestamptz not null default now(),
  constraint recent_plays_pkey primary key (city_id, viewer)
);
create index if not exists recent_plays_by_time on public.recent_plays (played_at);

-- Only reachable through count_play
revoke all on public.recent_plays from anon, authenticated;
alter table public.recent_plays enable row level security;

-- Count a play of a published city (anyone can, signed in or not)
create or replace function public.count_play(city_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  headers json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  who text;
begin
  if not exists (select 1 from public.cities c where c.id = count_play.city_id and c.published) then
    return;
  end if;
  --Signed out: the address Cloudflare saw (it can't be faked by the client), hashed so no address is stored
  who := coalesce(
    'user:' || auth.uid()::text,
    'ip:' || md5(coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-real-ip', split_part(headers ->> 'x-forwarded-for', ',', 1), ''))
  );
  --Forget plays older than an hour, so the table stays small
  delete from public.recent_plays where played_at < now() - interval '1 hour';
  insert into public.recent_plays (city_id, viewer) values (count_play.city_id, who)
    on conflict on constraint recent_plays_pkey do nothing;
  if found then
    update public.cities set plays = plays + 1 where id = count_play.city_id;
  end if;
end;
$$;

grant execute on function public.count_play(text) to anon, authenticated;

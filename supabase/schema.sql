-- =====================================================================
-- Formsache – Freunde-Funktion (Supabase)
-- Einmal komplett im SQL Editor von Supabase ausführen („Run“).
-- Mehrfaches Ausführen ist unschädlich.
--
-- Prinzip: Die Tabellen sind für die App direkt gesperrt (Row Level
-- Security ohne Freigaben). Alles läuft über die Funktionen unten. Sie
-- prüfen jedes Mal, wer angemeldet ist, und geben nur eigene Daten und
-- Daten von bestätigten Freunden heraus.
-- =====================================================================

-- ---------- Tabellen ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 30),
  code       text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.friendships (
  requester  uuid not null references public.profiles (id) on delete cascade,
  addressee  uuid not null references public.profiles (id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
-- je Paar nur eine Verbindung, egal wer angefragt hat
create unique index if not exists friendships_pair
  on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee on public.friendships (addressee);

create table if not exists public.week_stats (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  week       date not null check (extract(isodow from week) = 1),  -- Montag der Woche
  data       jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 4000),
  updated_at timestamptz not null default now(),
  primary key (user_id, week)
);

alter table public.profiles    enable row level security;
alter table public.friendships enable row level security;
alter table public.week_stats  enable row level security;
-- keine Policies = kein direkter Zugriff; zusätzlich Rechte entziehen
revoke all on public.profiles, public.friendships, public.week_stats from anon, authenticated;

-- ---------- Hilfsfunktion: neuer Freundes-Code ----------
create or replace function public.fs_new_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6);
$$;

-- ---------- Profil anlegen oder Namen ändern ----------
create or replace function public.fs_me(p_name text default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  -- Steuerzeichen entfernen, Leerraum zusammenfassen, höchstens 30 Zeichen
  v_name text := left(btrim(regexp_replace(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), 30);
  r      public.profiles;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.'; end if;

  select * into r from public.profiles where id = v_uid;
  if not found then
    if v_name = '' then return null; end if;   -- noch kein Profil
    loop
      begin
        insert into public.profiles (id, name, code)
        values (v_uid, v_name, public.fs_new_code())
        returning * into r;
        exit;
      exception when unique_violation then
        select * into r from public.profiles where id = v_uid;  -- parallel angelegt?
        if found then exit; end if;                              -- sonst: Code vergeben, neu würfeln
      end;
    end loop;
  elsif v_name <> '' and v_name <> r.name then
    update public.profiles set name = v_name where id = v_uid returning * into r;
  end if;

  return json_build_object('id', r.id, 'name', r.name, 'code', r.code);
end;
$$;

-- ---------- Freund per Code hinzufügen ----------
create or replace function public.fs_add(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  o      public.profiles;
  f      public.friendships;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.'; end if;
  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'Leg zuerst deinen Namen fest.';
  end if;

  select * into o from public.profiles where code = v_code;
  if not found then raise exception 'Diesen Code gibt es nicht.'; end if;
  if o.id = v_uid then raise exception 'Das ist dein eigener Code.'; end if;

  select * into f from public.friendships
  where (requester = v_uid and addressee = o.id) or (requester = o.id and addressee = v_uid);

  if found then
    -- Der andere hat mich schon angefragt: dann gilt mein Eintrag als Zusage
    if f.status = 'pending' and f.addressee = v_uid then
      update public.friendships set status = 'accepted'
      where requester = f.requester and addressee = f.addressee;
      return json_build_object('status', 'accepted', 'name', o.name);
    end if;
    return json_build_object('status', f.status, 'name', o.name);
  end if;

  if (select count(*) from public.friendships where requester = v_uid or addressee = v_uid) >= 50 then
    raise exception 'Mehr als 50 Freunde gehen nicht.';
  end if;

  insert into public.friendships (requester, addressee) values (v_uid, o.id);
  return json_build_object('status', 'pending', 'name', o.name);
end;
$$;

-- ---------- Anfrage annehmen oder ablehnen ----------
create or replace function public.fs_answer(p_other uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Nicht angemeldet.'; end if;
  if p_accept then
    update public.friendships set status = 'accepted'
    where requester = p_other and addressee = v_uid and status = 'pending';
  else
    delete from public.friendships
    where requester = p_other and addressee = v_uid and status = 'pending';
  end if;
end;
$$;

-- ---------- Freund entfernen / eigene Anfrage zurückziehen ----------
create or replace function public.fs_remove(p_other uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Nicht angemeldet.'; end if;
  delete from public.friendships
  where (requester = v_uid and addressee = p_other) or (requester = p_other and addressee = v_uid);
end;
$$;

-- ---------- Eigene Wochenwerte hochladen ----------
create or replace function public.fs_push(p_week date, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Nicht angemeldet.'; end if;
  if not exists (select 1 from public.profiles where id = v_uid) then return; end if;
  if p_week is null or extract(isodow from p_week) <> 1
     or p_week < current_date - 21 or p_week > current_date + 7 then
    raise exception 'Ungültige Woche.';
  end if;
  -- Schutz: nur ein Objekt, höchstens 16.000 Zeichen (normal sind ca. 400–1.200)
  if p_data is not null and (jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 16000) then
    raise exception 'Zu viele Daten.';
  end if;

  insert into public.week_stats (user_id, week, data, updated_at)
  values (v_uid, p_week, coalesce(p_data, '{}'::jsonb), now())
  on conflict (user_id, week) do update set data = excluded.data, updated_at = now();

  -- nur die letzten Wochen aufheben
  delete from public.week_stats where user_id = v_uid and week < current_date - 63;
end;
$$;

-- ---------- Alles für den Freunde-Reiter auf einmal ----------
create or replace function public.fs_overview()
returns json
language plpgsql
security definer
stable
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Nicht angemeldet.'; end if;
  return json_build_object(
    'me', (select json_build_object('id', id, 'name', name, 'code', code)
           from public.profiles where id = v_uid),
    'friends', coalesce((
      select json_agg(json_build_object(
               'id', p.id,
               'name', p.name,
               'status', f.status,
               'incoming', f.addressee = v_uid,
               'stats', case when f.status = 'accepted' then (
                  select coalesce(json_object_agg(s.week, s.data), '{}'::json)
                  from public.week_stats s
                  where s.user_id = p.id and s.week >= current_date - 21
               ) end,
               'updated', case when f.status = 'accepted' then (
                  select max(s.updated_at) from public.week_stats s where s.user_id = p.id
               ) end
             ) order by p.name)
      from public.friendships f
      join public.profiles p
        on p.id = case when f.requester = v_uid then f.addressee else f.requester end
      where f.requester = v_uid or f.addressee = v_uid
    ), '[]'::json)
  );
end;
$$;

-- ---------- Freunde-Funktion verlassen (alles löschen) ----------
create or replace function public.fs_leave()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Nicht angemeldet.'; end if;
  delete from public.profiles where id = v_uid;   -- löscht Freundschaften und Wochenwerte mit
  begin
    delete from auth.users where id = v_uid;      -- anonymes Login entfernen, falls erlaubt
  exception when others then null;
  end;
end;
$$;

-- ---------- Rechte: nur angemeldete Nutzer dürfen die Funktionen aufrufen ----------
revoke execute on function public.fs_new_code() from public, anon, authenticated;
revoke execute on function public.fs_me(text), public.fs_add(text), public.fs_answer(uuid, boolean),
  public.fs_remove(uuid), public.fs_push(date, jsonb), public.fs_overview(), public.fs_leave()
  from public, anon;
grant execute on function public.fs_me(text), public.fs_add(text), public.fs_answer(uuid, boolean),
  public.fs_remove(uuid), public.fs_push(date, jsonb), public.fs_overview(), public.fs_leave()
  to authenticated;

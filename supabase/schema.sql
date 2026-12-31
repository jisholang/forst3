-- Revier Forst 3: Datenbankschema für Supabase
-- Einmal komplett im SQL Editor des Supabase-Projekts ausführen.
-- Rechte:
--   aktive Mitglieder (Mitjäger): Strecke, To-dos und Einrichtungen lesen und bearbeiten,
--                                 Abschussplan und Revierdaten lesen
--   Admin (Jagdpächter):          alles, inklusive Verkauf und Mitgliederverwaltung
-- Neue Benutzer sind zunächst gesperrt, bis der Admin sie in der App freischaltet.

-- ---------- Mitglieder ----------
create table if not exists public.mitglieder (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  email     text,
  name      text,
  rolle     text not null default 'jaeger' check (rolle in ('admin', 'jaeger')),
  aktiv     boolean not null default false,
  erstellt  timestamptz not null default now()
);

create or replace function public.ist_mitglied() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mitglieder where user_id = auth.uid() and aktiv);
$$;

create or replace function public.ist_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mitglieder where user_id = auth.uid() and aktiv and rolle = 'admin');
$$;

-- Jeder neu angelegte Benutzer erscheint gesperrt in der Mitgliederliste.
create or replace function public.neues_mitglied() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.mitglieder (user_id, email, name)
  values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists bei_neuem_nutzer on auth.users;
create trigger bei_neuem_nutzer
  after insert on auth.users
  for each row execute function public.neues_mitglied();

-- Bereits vorhandene Benutzer übernehmen (falls vor dem Schema angelegt)
insert into public.mitglieder (user_id, email, name)
select id, email, split_part(email, '@', 1) from auth.users
on conflict (user_id) do nothing;

-- ---------- Daten ----------
create table if not exists public.strecke (
  id          text primary key default gen_random_uuid()::text,
  datum       date not null,
  uhrzeit     text,
  wildart     text not null,
  klasse      text,
  anzahl      integer not null default 1 check (anzahl >= 1),
  gewicht     numeric,
  jagdart     text not null default 'Ansitz',
  ort         text,
  pirsch      text,
  erleger     text,
  art         text not null default 'Erlegt',
  verwertung  text not null default 'offen',
  wus         text,
  bemerkung   text,
  erfasst_von uuid default auth.uid(),
  erstellt    timestamptz not null default now(),
  geaendert   timestamptz not null default now()
);

-- Spalten für Bestandsprojekte nachrüsten
alter table public.strecke add column if not exists jagdart text not null default 'Ansitz';
alter table public.strecke add column if not exists pirsch text;

create table if not exists public.verkauf (
  id          text primary key default gen_random_uuid()::text,
  datum       date not null,
  kaeufer     text not null,
  strecke_id  text references public.strecke(id) on delete set null,
  wildart     text,
  ware        text,
  gewicht     numeric,
  preis_kg    numeric,
  betrag      numeric,
  zahlungsart text,
  bezahlt     boolean not null default false,
  bemerkung   text,
  erstellt    timestamptz not null default now(),
  geaendert   timestamptz not null default now()
);

create table if not exists public.todos (
  id          text primary key default gen_random_uuid()::text,
  titel       text not null,
  kategorie   text,
  prio        text,
  faellig     date,
  ort         text,
  notiz       text,
  erledigt    boolean not null default false,
  erledigt_am date,
  erfasst_von uuid default auth.uid(),
  erstellt    timestamptz not null default now(),
  geaendert   timestamptz not null default now()
);

create table if not exists public.abschussplan (
  start            integer primary key,
  periode          text,
  soll             jsonb not null default '{}'::jsonb,
  verbiss          text,
  gutachten_jahr   text,
  uebertrag        jsonb not null default '{}'::jsonb,
  uebertrag_quelle text,
  bestaetigt       text,
  geaendert        timestamptz not null default now()
);

create table if not exists public.revier (
  id               text primary key default 'stammdaten',
  name             text,
  nr               text,
  geo              text,
  hegegemeinschaft text,
  flaeche          text,
  pacht_seit       date,
  behoerde         text,
  ansprech         text,
  telefon          text,
  email            text,
  az               text,
  geaendert        timestamptz not null default now()
);

create table if not exists public.einrichtungen (
  id          text primary key default gen_random_uuid()::text,
  name        text not null,
  typ         text,
  zustand     text not null default 'gut',
  lage        text,
  koordinaten text,
  kontrolle   date,
  bemerkung   text,
  erfasst_von uuid default auth.uid(),
  erstellt    timestamptz not null default now(),
  geaendert   timestamptz not null default now()
);

-- ---------- Zugriffsrechte ----------
revoke all on public.mitglieder, public.strecke, public.verkauf, public.todos, public.abschussplan, public.revier, public.einrichtungen from anon;
grant select, insert, update, delete on public.mitglieder, public.strecke, public.verkauf, public.todos, public.abschussplan, public.revier, public.einrichtungen to authenticated;
grant execute on function public.ist_mitglied(), public.ist_admin() to authenticated;

alter table public.mitglieder   enable row level security;
alter table public.strecke      enable row level security;
alter table public.verkauf      enable row level security;
alter table public.todos        enable row level security;
alter table public.abschussplan enable row level security;
alter table public.revier       enable row level security;
alter table public.einrichtungen enable row level security;

drop policy if exists "mitglieder lesen" on public.mitglieder;
drop policy if exists "mitglieder aendern" on public.mitglieder;
drop policy if exists "mitglieder loeschen" on public.mitglieder;
create policy "mitglieder lesen"    on public.mitglieder for select using (public.ist_mitglied() or user_id = auth.uid());
create policy "mitglieder aendern"  on public.mitglieder for update using (public.ist_admin()) with check (public.ist_admin());
create policy "mitglieder loeschen" on public.mitglieder for delete using (public.ist_admin());

drop policy if exists "strecke lesen" on public.strecke;
drop policy if exists "strecke anlegen" on public.strecke;
drop policy if exists "strecke aendern" on public.strecke;
drop policy if exists "strecke loeschen" on public.strecke;
create policy "strecke lesen"    on public.strecke for select using (public.ist_mitglied());
create policy "strecke anlegen"  on public.strecke for insert with check (public.ist_mitglied());
create policy "strecke aendern"  on public.strecke for update using (public.ist_mitglied()) with check (public.ist_mitglied());
create policy "strecke loeschen" on public.strecke for delete using (public.ist_mitglied());

drop policy if exists "todos lesen" on public.todos;
drop policy if exists "todos anlegen" on public.todos;
drop policy if exists "todos aendern" on public.todos;
drop policy if exists "todos loeschen" on public.todos;
create policy "todos lesen"    on public.todos for select using (public.ist_mitglied());
create policy "todos anlegen"  on public.todos for insert with check (public.ist_mitglied());
create policy "todos aendern"  on public.todos for update using (public.ist_mitglied()) with check (public.ist_mitglied());
create policy "todos loeschen" on public.todos for delete using (public.ist_mitglied());

drop policy if exists "einrichtungen lesen" on public.einrichtungen;
drop policy if exists "einrichtungen anlegen" on public.einrichtungen;
drop policy if exists "einrichtungen aendern" on public.einrichtungen;
drop policy if exists "einrichtungen loeschen" on public.einrichtungen;
create policy "einrichtungen lesen"    on public.einrichtungen for select using (public.ist_mitglied());
create policy "einrichtungen anlegen"  on public.einrichtungen for insert with check (public.ist_mitglied());
create policy "einrichtungen aendern"  on public.einrichtungen for update using (public.ist_mitglied()) with check (public.ist_mitglied());
create policy "einrichtungen loeschen" on public.einrichtungen for delete using (public.ist_mitglied());

drop policy if exists "abschussplan lesen" on public.abschussplan;
drop policy if exists "abschussplan admin" on public.abschussplan;
create policy "abschussplan lesen" on public.abschussplan for select using (public.ist_mitglied());
create policy "abschussplan admin" on public.abschussplan for all using (public.ist_admin()) with check (public.ist_admin());

drop policy if exists "revier lesen" on public.revier;
drop policy if exists "revier admin" on public.revier;
create policy "revier lesen" on public.revier for select using (public.ist_mitglied());
create policy "revier admin" on public.revier for all using (public.ist_admin()) with check (public.ist_admin());

drop policy if exists "verkauf admin" on public.verkauf;
create policy "verkauf admin" on public.verkauf for all using (public.ist_admin()) with check (public.ist_admin());

-- ---------- Keepalive ----------
-- Wird von GitHub Actions zweimal pro Woche aufgerufen, damit das kostenlose Projekt nicht pausiert.
create or replace function public.ping() returns text
language sql stable as $$ select 'ok'::text; $$;
grant execute on function public.ping() to anon, authenticated;

-- ---------- Karte aus QFieldCloud ----------
-- Wird vom Abgleich (sync/qfield_sync.py, GitHub Actions) mit dem Service-Key befüllt.
-- Mitglieder lesen; schreiben kann nur der Abgleich.
create table if not exists public.karte_features (
  id           text primary key,
  ebene        text not null,
  qf_fid       integer,
  name         text,
  props        jsonb not null default '{}'::jsonb,
  geom         jsonb not null,
  lat          double precision,
  lon          double precision,
  gueltig      boolean not null default true,
  aktualisiert timestamptz not null default now()
);
create table if not exists public.karte_meta (
  id    text primary key,
  stand timestamptz,
  info  jsonb not null default '{}'::jsonb
);
alter table public.einrichtungen add column if not exists qf_fid   integer;
alter table public.einrichtungen add column if not exists qf_name  text;
alter table public.einrichtungen add column if not exists qf_fehlt boolean not null default false;

revoke all on public.karte_features, public.karte_meta from anon;
grant select on public.karte_features, public.karte_meta to authenticated;
alter table public.karte_features enable row level security;
alter table public.karte_meta     enable row level security;
drop policy if exists "karte lesen" on public.karte_features;
drop policy if exists "karte_meta lesen" on public.karte_meta;
create policy "karte lesen"      on public.karte_features for select using (public.ist_mitglied());
create policy "karte_meta lesen" on public.karte_meta     for select using (public.ist_mitglied());

-- Abgleich-Programm (GitHub) arbeitet mit dem service_role-Schlüssel
grant select, insert, update, delete on all tables in schema public to service_role;

-- ---------- Gastzugang (nur Karte) ----------
-- Rolle 'gast': sieht nur die Revierkarte (Kartenobjekte und Namen der Einrichtungen), sonst nichts.
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.mitglieder'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%rolle%' loop
    execute format('alter table public.mitglieder drop constraint %I', c);
  end loop;
end $$;
alter table public.mitglieder add constraint mitglieder_rolle_check check (rolle in ('admin', 'jaeger', 'gast'));

create or replace function public.ist_mitglied() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mitglieder where user_id = auth.uid() and aktiv and rolle <> 'gast');
$$;

create or replace function public.ist_kartenleser() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mitglieder where user_id = auth.uid() and aktiv);
$$;
grant execute on function public.ist_kartenleser() to authenticated;

drop policy if exists "karte lesen" on public.karte_features;
drop policy if exists "karte_meta lesen" on public.karte_meta;
create policy "karte lesen"      on public.karte_features for select using (public.ist_kartenleser());
create policy "karte_meta lesen" on public.karte_meta     for select using (public.ist_kartenleser());

-- Nur Namen der Einrichtungen zu den QField-Punkten, für die Kartenbeschriftung
create or replace function public.karte_namen() returns table (qf_fid integer, name text)
language sql stable security definer set search_path = public as $$
  select e.qf_fid, e.name from public.einrichtungen e where e.qf_fid is not null and public.ist_kartenleser();
$$;
revoke execute on function public.karte_namen() from public, anon;
grant execute on function public.karte_namen() to authenticated;

-- ---------- Behörde getrennt (nur Jagdpächter) und Revier-Informationen ----------
create table if not exists public.behoerde (
  id         text primary key default 'stammdaten',
  behoerde   text,
  ansprech   text,
  telefon    text,
  email      text,
  az         text,
  nr         text,
  pacht_seit date,
  geaendert  timestamptz not null default now()
);
alter table public.behoerde enable row level security;
revoke all on public.behoerde from anon;
grant select, insert, update, delete on public.behoerde to authenticated;
grant select, insert, update, delete on public.behoerde to service_role;
drop policy if exists "behoerde admin" on public.behoerde;
create policy "behoerde admin" on public.behoerde for all using (public.ist_admin()) with check (public.ist_admin());

-- Freitext für alle Mitglieder (Notrufnummern, Nachsuche, Wildbretabgabe, Reviernachbarn)
alter table public.revier add column if not exists infos text;

-- Behördendaten aus der Tabelle revier übernehmen und dort leeren
insert into public.behoerde (id, behoerde, ansprech, telefon, email, az, nr, pacht_seit)
  select id, behoerde, ansprech, telefon, email, az, nr, pacht_seit from public.revier
  on conflict (id) do nothing;
update public.revier set behoerde = null, ansprech = null, telefon = null, email = null, az = null, nr = null, pacht_seit = null
  where exists (select 1 from public.behoerde b where b.id = revier.id);

-- ---------- Wetter, Nutzungsart der Einrichtungen, Ansitz-Dokumentation ----------
alter table public.strecke
  add column if not exists w_temp numeric,
  add column if not exists w_wind numeric,
  add column if not exists w_windrichtung text,
  add column if not exists w_wolken integer,
  add column if not exists w_niederschlag numeric,
  add column if not exists w_mond text;

alter table public.einrichtungen add column if not exists nutzung text[] not null default '{}';

create table if not exists public.ansitze (
  id             text primary key default gen_random_uuid()::text,
  datum          date not null,
  beginn         text,
  ende           text,
  jaeger         text,
  stand          text,
  standort       text,
  anblick        jsonb not null default '[]'::jsonb,
  notiz          text,
  w_temp         numeric,
  w_wind         numeric,
  w_windrichtung text,
  w_wolken       integer,
  w_niederschlag numeric,
  w_mond         text,
  erfasst_von    uuid default auth.uid(),
  erstellt       timestamptz not null default now(),
  geaendert      timestamptz not null default now()
);
alter table public.ansitze enable row level security;
revoke all on public.ansitze from anon;
grant select, insert, update, delete on public.ansitze to authenticated;
grant select, insert, update, delete on public.ansitze to service_role;
drop policy if exists "ansitze lesen" on public.ansitze;
drop policy if exists "ansitze anlegen" on public.ansitze;
drop policy if exists "ansitze aendern" on public.ansitze;
drop policy if exists "ansitze loeschen" on public.ansitze;
create policy "ansitze lesen"    on public.ansitze for select using (public.ist_mitglied());
create policy "ansitze anlegen"  on public.ansitze for insert with check (public.ist_mitglied());
create policy "ansitze aendern"  on public.ansitze for update using (public.ist_mitglied()) with check (public.ist_mitglied());
create policy "ansitze loeschen" on public.ansitze for delete using (public.ist_mitglied());

-- Wetterquelle (DWD-Station bzw. Hand-Korrektur)
alter table public.strecke add column if not exists w_quelle text;
alter table public.ansitze add column if not exists w_quelle text;

-- ---------- Wildbret-Rechnungen ----------
alter table public.verkauf
  add column if not exists rechnung_nr text,
  add column if not exists rechnung_datum date,
  add column if not exists rechnung_an text;
create index if not exists verkauf_rechnung_nr on public.verkauf (rechnung_nr);

create table if not exists public.rechnung_daten (
  id            text primary key default 'stammdaten',
  vorname       text,
  nachname      text,
  titel         text,
  adresse       text,
  ort           text,
  email         text,
  telefon       text,
  kontoinhaber  text,
  bank          text,
  iban          text,
  bic           text,
  steuernr      text,
  steuerhinweis text,
  zahlungsziel  integer default 14,
  geaendert     timestamptz default now()
);
alter table public.rechnung_daten enable row level security;
revoke all on public.rechnung_daten from anon;
grant select, insert, update, delete on public.rechnung_daten to authenticated;
drop policy if exists "rechnung_daten admin" on public.rechnung_daten;
create policy "rechnung_daten admin" on public.rechnung_daten for all using (public.ist_admin()) with check (public.ist_admin());

-- Ejecutar en Supabase antes de usar los campos nuevos del MVP.
alter table public.participants
  add column if not exists category text not null default 'Fondo',
  add column if not exists servings integer not null default 1,
  add column if not exists dietary_notes text not null default '',
  add column if not exists status text not null default 'Confirmado';

alter table public.participants
  add constraint participants_members_count_positive check (members_count > 0),
  add constraint participants_servings_positive check (servings > 0);

create index if not exists participants_category_idx on public.participants(category);

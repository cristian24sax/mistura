-- Campos del modelo buffet: cada familia registra un aporte y una bebida.
alter table public.participants
  add column if not exists beverage text not null default '',
  add column if not exists preference text not null default '';

create index if not exists participants_beverage_idx on public.participants(beverage);

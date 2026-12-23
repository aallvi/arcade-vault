create table public.games (
  id         text primary key,
  title      text not null,
  created_at timestamptz not null default now()
);
alter table public.games enable row level security;
create policy "games_select" on public.games for select to anon using (true);

insert into public.games (id, title) values
  ('bloque-buster', 'BLOQUE BUSTER'),
  ('caida', 'CAÍDA'),
  ('serpentina', 'SERPENTINA'),
  ('gloton', 'GLOTÓN'),
  ('invasores', 'INVASORES'),
  ('rocas', 'ROCAS'),
  ('ranaria', 'RANARIA'),
  ('duelo-pixel', 'DUELO PIXEL');

-- Patrón: una tabla de scores por juego. Para cambiar el esquema, repetir en las 8.
do $$
declare
  g record;
  t text;
begin
  for g in select id from public.games loop
    t := 'scores_' || replace(g.id, '-', '_');
    execute format($f$
      create table public.%1$I (
        id          bigint generated always as identity primary key,
        game_id     text not null default %2$L references public.games(id),
        player_name text not null check (char_length(player_name) between 1 and 10),
        score       integer not null check (score >= 0),
        created_at  timestamptz not null default now()
      )$f$, t, g.id);
    execute format('create index %I on public.%I (score desc, created_at asc)', t || '_score_idx', t);
    execute format('create index %I on public.%I (game_id)', t || '_game_id_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to anon using (true)', t || '_select', t);
    execute format('create policy %I on public.%I for insert to anon with check (true)', t || '_insert', t);
  end loop;
end $$;

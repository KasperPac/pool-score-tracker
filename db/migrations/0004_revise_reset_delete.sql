-- PST-1c (KAS-1772): type a score, reset a rivalry, delete a rivalry, each with Undo. This only adds.
-- Nothing is ever really removed: a deleted rivalry keeps its row (deleted_at), a reset keeps its games
-- (marked deleted by the reset's event), so Undo can bring everything back exactly. Existing rows are unchanged.

alter table rivalries add column deleted_at timestamptz;
alter table rivalries add column deleted_by uuid references players (id);
alter table rivalries add constraint rivalries_deleted_pair check ((deleted_at is null) = (deleted_by is null));

-- One row for each change a player makes to a whole rivalry. It says who and when (shown to the rival), holds the
-- save key that makes a retry safe, and holds what a typed score or reset replaced, so Undo can put it back.
-- seat1/seat2 are the typed score by seat (1 started the rivalry), as in games.winner_seat.
create table rivalry_events (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  rivalry_id uuid not null references rivalries (id) on delete cascade,
  kind text not null check (kind in ('set_score', 'reset', 'delete')),
  game_type text check (game_type in ('8-ball', '9-ball')),
  seat1 integer check (seat1 between 0 and 999),
  seat2 integer check (seat2 between 0 and 999),
  prev_adjustments jsonb not null default '{}'::jsonb,
  by_player uuid not null references players (id),
  at timestamptz not null default now(),
  save_key uuid,
  undone_at timestamptz,
  check ((kind = 'set_score') = (game_type is not null and seat1 is not null and seat2 is not null))
);
create unique index rivalry_events_save_key on rivalry_events (by_player, save_key) where save_key is not null;
create index rivalry_events_rivalry on rivalry_events (rivalry_id, seq desc);

-- A typed score is kept as an adjustment on top of the games: score = counted games + adjustment, by seat.
-- The adjustment can be negative (a typed score lower than the games logged).
create table score_adjustments (
  rivalry_id uuid not null references rivalries (id) on delete cascade,
  game_type text not null check (game_type in ('8-ball', '9-ball')),
  seat1 integer not null,
  seat2 integer not null,
  updated_at timestamptz not null default now(),
  primary key (rivalry_id, game_type)
);

-- The games a reset took off the score (they also carry deleted_at, so every existing query skips them).
alter table games add column reset_event_id uuid references rivalry_events (id);
create index games_reset_event on games (reset_event_id) where reset_event_id is not null;

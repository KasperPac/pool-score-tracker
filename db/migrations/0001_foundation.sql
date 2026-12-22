-- Pool Score Tracker, outcome 1: the whole schema (KAS-1562).
-- Access rule: a player reads and writes only rivalries they are one of the two players of.
-- That rule lives in lib/rivalries.ts (every query takes the player id) and is tested in tests/unit/schema-and-access.test.ts.

create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  email text not null check (char_length(email) between 3 and 254),
  password_hash text not null,
  created_at timestamptz not null default now()
);
-- One account per email, ignoring capitals.
create unique index players_email_unique on players (lower(email));

create table sessions (
  token_hash text primary key,
  player_id uuid not null references players (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_player_id on sessions (player_id);

-- player_1 started the rivalry (red mark). player_2 is null until the rival joins;
-- until then the rival is only the name typed when the rivalry was started.
create table rivalries (
  id uuid primary key default gen_random_uuid(),
  player_1_id uuid not null references players (id),
  player_2_id uuid references players (id),
  rival_name text not null check (char_length(btrim(rival_name)) between 1 and 60),
  created_at timestamptz not null default now(),
  check (player_2_id is null or player_2_id <> player_1_id)
);
create index rivalries_player_1 on rivalries (player_1_id);
create index rivalries_player_2 on rivalries (player_2_id) where player_2_id is not null;

-- An invite link. Only a hash of the link's secret is stored. A used invite stays on record,
-- so a used link can never add a third player.
create table invites (
  id uuid primary key default gen_random_uuid(),
  rivalry_id uuid not null references rivalries (id) on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references players (id),
  created_at timestamptz not null default now(),
  used_by uuid references players (id),
  used_at timestamptz,
  check ((used_by is null) = (used_at is null))
);
create index invites_rivalry_id on invites (rivalry_id);

-- Venues belong to one rivalry. "The Royal" and "the royal" are the same venue (check 4).
create table venues (
  id uuid primary key default gen_random_uuid(),
  rivalry_id uuid not null references rivalries (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, rivalry_id)
);
create unique index venues_name_unique on venues (rivalry_id, lower(regexp_replace(btrim(name), '\s+', ' ', 'g')));

-- winner_seat 1 is the player who started the rivalry, 2 is the rival; this works before the rival has joined.
-- won_by is a code; the words shown to players are in the app.
-- A deleted game keeps its row (deleted_at) so Undo can bring it back.
create table games (
  id uuid primary key default gen_random_uuid(),
  rivalry_id uuid not null references rivalries (id) on delete cascade,
  played_on date not null,
  game_type text not null check (game_type in ('8-ball', '9-ball')),
  winner_seat smallint not null check (winner_seat in (1, 2)),
  venue_id uuid not null,
  won_by text not null,
  created_by uuid not null references players (id),
  created_at timestamptz not null default now(),
  edited_by uuid references players (id),
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid references players (id),
  foreign key (venue_id, rivalry_id) references venues (id, rivalry_id),
  check (
    (game_type = '8-ball' and won_by in ('clean_black', 'black_potted_early', 'foul_on_black', 'conceded', 'other'))
    or (game_type = '9-ball' and won_by in ('sank_nine', 'nine_on_break', 'three_fouls', 'conceded', 'other'))
  ),
  check ((edited_by is null) = (edited_at is null)),
  check ((deleted_by is null) = (deleted_at is null))
);
create index games_rivalry_played on games (rivalry_id, played_on desc, created_at desc) where deleted_at is null;

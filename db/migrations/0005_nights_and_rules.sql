-- PST-2 part 1 (KAS-1904): house rules, who broke, break-and-dish and notes. This only adds.
-- Nights, streaks, last 10, rounds bought, badges and the break figures are NOT stored: they are worked out from
-- the games every time (lib/standings.ts), so edits, deletes, resets and every Undo are right at once. Existing rows
-- are unchanged, and every existing game reads "who broke: not recorded", no break-and-dish, no note.

-- House rules, one set per rivalry. A rivalry has a row only once a player has saved something ("No house rules yet"
-- until then). A reset leaves it alone, because the rules belong to the rivalry and not to its score.
-- rounds_on / rounds_per: the rounds tally is on or off, and which rule it follows when on. Turning it off keeps
-- rounds_per, so turning it back on restores the rule that was set before it was turned off.
create table house_rules (
  rivalry_id uuid primary key references rivalries (id) on delete cascade,
  foul text check (foul in ('two_shots', 'ball_in_hand')),
  black_on_break text check (black_on_break in ('wins', 'rerack')),
  rounds_per text not null default 'game' check (rounds_per in ('game', 'night')),
  rounds_on boolean not null default true,
  own_rules text check (char_length(own_rules) between 1 and 500),
  changed_by uuid not null references players (id),
  changed_at timestamptz not null default now()
);

-- Who broke (seat 1 started the rivalry, as winner_seat), break-and-dish (only when the breaker won), and a note.
alter table games add column broke_seat smallint check (broke_seat in (1, 2));
alter table games add column break_and_dish boolean not null default false;
alter table games add constraint games_break_and_dish_breaker_won check (not break_and_dish or broke_seat = winner_seat);
alter table games add column note text check (char_length(note) between 1 and 280);
alter table games add column note_by uuid references players (id);
alter table games add column note_at timestamptz;
-- True once someone has changed a note that already had text ("edited by").
alter table games add column note_edited boolean not null default false;
alter table games add constraint games_note_pair check ((note is null) = (note_by is null) and (note is null) = (note_at is null));

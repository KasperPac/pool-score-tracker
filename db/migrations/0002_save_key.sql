-- A save key makes a retried save safe: the log sheet makes one key when it opens and sends it with every
-- attempt, so a lost answer followed by "Try again" finds the game already saved instead of logging it twice.
alter table games add column save_key uuid;
create unique index games_save_key on games (created_by, save_key) where save_key is not null;

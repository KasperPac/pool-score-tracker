-- PST-1b (KAS-1724): one tap logs a game; the pub and "how it was won" are optional extras filled in afterwards.
-- This only relaxes two columns. Nothing is dropped or rewritten, and every existing game keeps its pub and "won by".
-- The foreign key to venues and the won_by check treat a null as "not recorded" and still reject a wrong value.
alter table games alter column venue_id drop not null;
alter table games alter column won_by drop not null;

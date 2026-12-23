import type { Db } from "./db";
import { GAME_TYPES, type GameType } from "./game-options";
import { getHouseRules, type HouseRules } from "./house-rules";
import { isUuid } from "./validate";

// PST-2: nights, streaks, last 10, rounds bought, badges and the break figures. Nothing here is stored: every figure is worked
// out from the rivalry's games (the ones not deleted or taken off by a reset) each time it is asked for, so an edit, a delete,
// a date or pub change, a reset and every Undo are right straight away, and a badge disappears with the games that earned it.
// Typed-in points are not games: they are never in these lists, so they never form a night, start or break a streak,
// appear in Last 10, earn a badge or add a round. `countedFromLoggedGames` says when a typed-in amount exists, so the screen can say so.
// Like every read of rivalry data, it takes the viewer's id and answers null for a rivalry the viewer isn't one of the two players of.

export const PUB_NOT_RECORDED = "Pub not recorded";
export const LAST_GAMES = 10;
export const STREAK_BADGE_LEVELS = [3, 5, 10] as const;
export const WINS_BADGE_LEVELS = [10, 25, 50, 100] as const;

export type Side = "you" | "rival";

/** A game as these figures need it, from the viewer's side. Games arrive in order: by date, then the order they were logged. */
export interface LoggedGame {
  id: string;
  /** YYYY-MM-DD. */
  playedOn: string;
  gameType: GameType;
  winner: Side;
  venueId: string | null;
  venueName: string | null;
  /** Null: who broke is not recorded. */
  broke: Side | null;
  breakAndDish: boolean;
  note: string | null;
  /** Who last wrote the note; set only when a note has been changed after it was first written. */
  noteEditedBy: Side | null;
}

export interface Night {
  /** YYYY-MM-DD. */
  playedOn: string;
  venueId: string | null;
  /** The pub, or "Pub not recorded" for games with none. */
  title: string;
  you: number;
  rival: number;
  /** Who won more games that night; "draw" when equal (a drawn night gives nobody the night). */
  result: Side | "draw";
  gameIds: string[];
}

export interface NightsTally {
  you: number;
  rival: number;
  drawn: number;
  nights: number;
}

export interface Streaks {
  /** Who won the latest games in a row, and how many; null with no games. */
  current: { side: Side; length: number } | null;
  longest: { you: number; rival: number };
}

export interface LastGame {
  id: string;
  playedOn: string;
  gameType: GameType;
  viewerWon: boolean;
  venueName: string | null;
  broke: Side | null;
  breakAndDish: boolean;
  note: string | null;
  noteEditedBy: Side | null;
}

export interface Badge {
  /** Stable for one badge of one player in one game type, for example "8-ball:streak:3:you". */
  key: string;
  kind: "streak" | "wins";
  level: number;
  /** "3 in a row" or "10 wins". */
  label: string;
  side: Side;
  gameType: GameType;
  /** The game that earned it, and its date. */
  gameId: string;
  earnedOn: string;
}

export interface BreakFigures {
  /** For each player: games they broke, how many of those they won, and break-and-dish wins. */
  you: { broke: number; won: number; breakAndDish: number };
  rival: { broke: number; won: number; breakAndDish: number };
  /** Games with who broke not recorded. */
  notRecorded: number;
}

export interface RoundsBought {
  rule: "per_game" | "per_night";
  you: number;
  rival: number;
}

export interface TypeStandings {
  gameType: GameType;
  /** Newest date first; within a date, the night whose first game was logged first. */
  nights: Night[];
  nightsTally: NightsTally;
  streaks: Streaks;
  /** The 10 most recent games, newest first (fewer when fewer were logged). */
  last10: LastGame[];
  /** In the order they were earned. */
  badges: Badge[];
  breaks: BreakFigures;
  /** True when a typed-in score exists for this type: the sections above count logged games only. */
  countedFromLoggedGames: boolean;
}

export interface Standings {
  "8-ball": TypeStandings;
  "9-ball": TypeStandings;
  /** One tally for the whole rivalry, both game types together; null when the rounds rule is off. */
  rounds: RoundsBought | null;
  /** True when any typed-in score exists: the rounds tally counts logged games only. */
  roundsCountedFromLoggedGames: boolean;
  houseRules: HouseRules;
}

const other = (side: Side): Side => (side === "you" ? "rival" : "you");

/** Games of the same date and pub (no pub is one pub) form a night. */
function nightKey(game: LoggedGame): string {
  return `${game.playedOn}|${game.venueId ?? ""}`;
}

/** Nights in the games' own order; `games` may mix game types only when the caller wants a night across both (the rounds rule). */
function groupNights(games: LoggedGame[]): Night[] {
  const nights = new Map<string, Night>();
  for (const game of games) {
    const key = nightKey(game);
    let night = nights.get(key);
    if (!night) {
      night = { playedOn: game.playedOn, venueId: game.venueId, title: game.venueName ?? PUB_NOT_RECORDED, you: 0, rival: 0, result: "draw", gameIds: [] };
      nights.set(key, night);
    }
    night[game.winner] += 1;
    night.gameIds.push(game.id);
  }
  const list = [...nights.values()];
  for (const night of list) night.result = night.you === night.rival ? "draw" : night.you > night.rival ? "you" : "rival";
  // Map keeps first-logged order, and a sort is stable: newest date first, then the night begun first.
  return list.sort((a, b) => (a.playedOn < b.playedOn ? 1 : a.playedOn > b.playedOn ? -1 : 0));
}

/** The nights of one game type, newest date first. */
export function nightsOf(games: LoggedGame[], type: GameType): Night[] {
  return groupNights(games.filter((game) => game.gameType === type));
}

export function tallyNights(nights: Night[]): NightsTally {
  const tally: NightsTally = { you: 0, rival: 0, drawn: 0, nights: nights.length };
  for (const night of nights) {
    if (night.result === "draw") tally.drawn += 1;
    else tally[night.result] += 1;
  }
  return tally;
}

/** Streaks over one game type's games, in order. */
export function streaksOf(games: LoggedGame[], type: GameType): Streaks {
  const longest = { you: 0, rival: 0 };
  let current: Streaks["current"] = null;
  for (const game of games) {
    if (game.gameType !== type) continue;
    current = current && current.side === game.winner ? { side: game.winner, length: current.length + 1 } : { side: game.winner, length: 1 };
    longest[game.winner] = Math.max(longest[game.winner], current.length);
  }
  return { current, longest };
}

/** The most recent games of one type, newest first. */
export function lastGamesOf(games: LoggedGame[], type: GameType, limit: number = LAST_GAMES): LastGame[] {
  return games
    .filter((game) => game.gameType === type)
    .slice(-limit)
    .reverse()
    .map((game) => ({
      id: game.id,
      playedOn: game.playedOn,
      gameType: game.gameType,
      viewerWon: game.winner === "you",
      venueName: game.venueName,
      broke: game.broke,
      breakAndDish: game.breakAndDish,
      note: game.note,
      noteEditedBy: game.noteEditedBy,
    }));
}

/**
 * Badges of one game type: each player's 3, 5 and 10 wins in a row and 10, 25, 50 and 100 wins, each earned by the game
 * that reached it (and dated by that game). A badge exists only while the games that earned it do.
 */
export function badgesOf(games: LoggedGame[], type: GameType): Badge[] {
  const badges: Badge[] = [];
  const wins = { you: 0, rival: 0 };
  let run: { side: Side; length: number } | null = null;
  const add = (kind: Badge["kind"], level: number, side: Side, game: LoggedGame) =>
    badges.push({ key: `${type}:${kind}:${level}:${side}`, kind, level, label: kind === "streak" ? `${level} in a row` : `${level} wins`, side, gameType: type, gameId: game.id, earnedOn: game.playedOn });
  for (const game of games) {
    if (game.gameType !== type) continue;
    const side = game.winner;
    run = run && run.side === side ? { side, length: run.length + 1 } : { side, length: 1 };
    wins[side] += 1;
    for (const level of STREAK_BADGE_LEVELS) if (run.length === level) add("streak", level, side, game);
    for (const level of WINS_BADGE_LEVELS) if (wins[side] === level) add("wins", level, side, game);
  }
  return badges;
}

export function breakFiguresOf(games: LoggedGame[], type: GameType): BreakFigures {
  const figures: BreakFigures = { you: { broke: 0, won: 0, breakAndDish: 0 }, rival: { broke: 0, won: 0, breakAndDish: 0 }, notRecorded: 0 };
  for (const game of games) {
    if (game.gameType !== type) continue;
    if (!game.broke) {
      figures.notRecorded += 1;
      continue;
    }
    const mine = figures[game.broke];
    mine.broke += 1;
    if (game.winner === game.broke) {
      mine.won += 1;
      if (game.breakAndDish) mine.breakAndDish += 1;
    }
  }
  return figures;
}

/**
 * Rounds bought, both game types together ("a round is a round"). After each game: the loser of every game buys one.
 * After each night: the loser of each night buys one, where a night is a date and a pub across both types, and a drawn night gives none.
 */
export function roundsOf(games: LoggedGame[], rule: "per_game" | "per_night"): RoundsBought {
  const bought = { you: 0, rival: 0 };
  if (rule === "per_game") {
    for (const game of games) bought[other(game.winner)] += 1;
  } else {
    for (const night of groupNights(games)) if (night.result !== "draw") bought[other(night.result)] += 1;
  }
  return { rule, ...bought };
}

export function typeStandings(games: LoggedGame[], type: GameType, typedIn: boolean): TypeStandings {
  const nights = nightsOf(games, type);
  return {
    gameType: type,
    nights,
    nightsTally: tallyNights(nights),
    streaks: streaksOf(games, type),
    last10: lastGamesOf(games, type),
    badges: badgesOf(games, type),
    breaks: breakFiguresOf(games, type),
    countedFromLoggedGames: typedIn,
  };
}

interface GameRowSql {
  id: string;
  played_on: string;
  game_type: GameType;
  winner_seat: 1 | 2;
  venue_id: string | null;
  venue_name: string | null;
  broke_seat: 1 | 2 | null;
  break_and_dish: boolean;
  note: string | null;
  note_by: string | null;
  note_edited: boolean;
  viewer_seat: 1 | 2;
}

/** The rivalry's games in order (by date, then the order logged that day), from the viewer's side; empty when the rivalry isn't the viewer's. */
export async function loadLoggedGames(db: Db, viewerId: string, rivalryId: string): Promise<LoggedGame[]> {
  if (!isUuid(rivalryId)) return [];
  const { rows } = await db.query<GameRowSql>(
    `select g.id, to_char(g.played_on, 'YYYY-MM-DD') as played_on, g.game_type, g.winner_seat, g.venue_id, v.name as venue_name,
            g.broke_seat, g.break_and_dish, g.note, g.note_by, g.note_edited,
            case when r.player_1_id = $1 then 1 else 2 end as viewer_seat
       from games g
       join rivalries r on r.id = g.rivalry_id
       left join venues v on v.id = g.venue_id
      where g.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null and g.deleted_at is null
      order by g.played_on asc, g.created_at asc, g.id asc`,
    [viewerId, rivalryId],
  );
  return rows.map((row) => {
    const side = (seat: 1 | 2): Side => (seat === row.viewer_seat ? "you" : "rival");
    return {
      id: row.id,
      playedOn: row.played_on,
      gameType: row.game_type,
      winner: side(row.winner_seat),
      venueId: row.venue_id,
      venueName: row.venue_name,
      broke: row.broke_seat === null ? null : side(row.broke_seat),
      breakAndDish: row.break_and_dish,
      note: row.note,
      noteEditedBy: row.note !== null && row.note_edited && row.note_by ? (row.note_by === viewerId ? "you" : "rival") : null,
    };
  });
}

/** Which game types have a typed-in amount (a typed score that differs from the games logged). */
async function typedInTypes(db: Db, rivalryId: string): Promise<Set<GameType>> {
  const { rows } = await db.query<{ game_type: GameType }>(`select game_type from score_adjustments where rivalry_id = $1 and (seat1 <> 0 or seat2 <> 0)`, [rivalryId]);
  return new Set(rows.map((row) => row.game_type));
}

/** Everything PST-2 works out from the games, for both game types, the rounds tally and the house rules. Null unless the viewer is one of the two players. */
export async function getStandings(db: Db, viewerId: string, rivalryId: string): Promise<Standings | null> {
  const houseRules = await getHouseRules(db, viewerId, rivalryId);
  if (!houseRules) return null;
  const games = await loadLoggedGames(db, viewerId, rivalryId);
  const typed = await typedInTypes(db, rivalryId);
  const [eight, nine] = GAME_TYPES.map((type) => typeStandings(games, type, typed.has(type)));
  return {
    "8-ball": eight,
    "9-ball": nine,
    rounds: houseRules.roundsOn ? roundsOf(games, houseRules.roundsPer === "night" ? "per_night" : "per_game") : null,
    roundsCountedFromLoggedGames: typed.size > 0,
    houseRules,
  };
}

/** The badges the given game earned (a game can earn two at once: the 10th win in a row is also the 10th win). */
export async function badgesEarnedBy(db: Db, viewerId: string, rivalryId: string, gameId: string): Promise<Badge[]> {
  const games = await loadLoggedGames(db, viewerId, rivalryId);
  const game = games.find((entry) => entry.id === gameId);
  return game ? badgesOf(games, game.gameType).filter((badge) => badge.gameId === gameId) : [];
}

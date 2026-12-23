import type { Db } from "./db";
import { cleanFreeText, RULES_MAX } from "./text";
import { isUuid } from "./validate";

// PST-2: the house rules saved on a rivalry and shown to both players. One set per rivalry. Either player can change them;
// the page shows who changed them last and when. They belong to the rivalry, not to the score, so a reset leaves them alone.
// Like every read and write of rivalry data, each function takes the viewer's id and answers "not-found" for a rivalry the
// viewer isn't one of the two players of (or that doesn't exist): the two look the same, on purpose.

export type Foul = "two_shots" | "ball_in_hand";
export type BlackOnBreak = "wins" | "rerack";
export type RoundsRule = "per_game" | "per_night" | "off";

const FOULS: readonly string[] = ["two_shots", "ball_in_hand"];
const BLACKS: readonly string[] = ["wins", "rerack"];

export interface HouseRules {
  /** False until a player has saved something: the screen then says "No house rules yet" (and still shows the default rounds rule). */
  set: boolean;
  foul: Foul | null;
  blackOnBreak: BlackOnBreak | null;
  /** The rounds tally is on or off; when off it is hidden for both players. */
  roundsOn: boolean;
  /** The rule the tally follows while on (and the one it comes back with after being turned off). "game": the default, loser buys after each game. */
  roundsPer: "game" | "night";
  /** The rule as one of the three choices: "off" while the tally is off. */
  roundsRule: RoundsRule;
  /** Up to 500 characters, as typed (line breaks kept). */
  ownRules: string | null;
  /** Who last changed them; null while `set` is false. */
  changedBy: { you: boolean; name: string } | null;
  /** When, as an ISO time and as the UTC day. */
  changedAt: string | null;
  changedOn: string | null;
}

interface Row {
  foul: Foul | null;
  black_on_break: BlackOnBreak | null;
  rounds_per: "game" | "night" | null;
  rounds_on: boolean | null;
  own_rules: string | null;
  changed_by_you: boolean | null;
  changed_by_name: string | null;
  changed_at: string | null;
  changed_on: string | null;
}

/** The house rules of a rivalry the viewer is one of the two players of; null otherwise. A rivalry with none saved shows the defaults, with `set` false. */
export async function getHouseRules(db: Db, viewerId: string, rivalryId: string): Promise<HouseRules | null> {
  if (!isUuid(rivalryId)) return null;
  const { rows } = await db.query<Row>(
    `select h.foul, h.black_on_break, h.rounds_per, h.rounds_on, h.own_rules, (h.changed_by = $1) as changed_by_you, p.name as changed_by_name,
            to_char(h.changed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as changed_at,
            to_char(h.changed_at at time zone 'UTC', 'YYYY-MM-DD') as changed_on
       from rivalries r
       left join house_rules h on h.rivalry_id = r.id
       left join players p on p.id = h.changed_by
      where r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null`,
    [viewerId, rivalryId],
  );
  const row = rows[0];
  if (!row) return null;
  const set = row.changed_at !== null;
  const roundsOn = row.rounds_on ?? true;
  const roundsPer = row.rounds_per ?? "game";
  return {
    set,
    foul: row.foul,
    blackOnBreak: row.black_on_break,
    roundsOn,
    roundsPer,
    roundsRule: !roundsOn ? "off" : roundsPer === "night" ? "per_night" : "per_game",
    ownRules: row.own_rules,
    changedBy: set ? { you: row.changed_by_you === true, name: row.changed_by_name ?? "" } : null,
    changedAt: row.changed_at,
    changedOn: row.changed_on,
  };
}

export interface HouseRulesInput {
  /** "two_shots" or "ball_in_hand"; null or "" clears it; left out keeps it. */
  foul?: unknown;
  /** "wins" or "rerack"; null or "" clears it; left out keeps it. */
  blackOnBreak?: unknown;
  /** "per_game", "per_night" or "off"; "on" turns the tally back on with the rule it had; left out keeps it. */
  roundsRule?: unknown;
  /** Up to 500 characters; null or only spaces clears it; left out keeps it. */
  ownRules?: unknown;
}

export type SaveRulesResult = { ok: true; rules: HouseRules } | { ok: false; problem: "not-found" | "invalid" };

/**
 * Saves the house rules for either player. Anything left out stays as it is; anything not valid (a choice that isn't one of
 * the options, rules over 500 characters) is refused with no change. A save that changes nothing leaves "Changed by" alone,
 * so a repeated request never applies twice.
 */
export async function saveHouseRules(db: Db, viewerId: string, rivalryId: string, input: HouseRulesInput): Promise<SaveRulesResult> {
  // Who is asking comes first: a stranger never learns whether the values were fine.
  const current = await getHouseRules(db, viewerId, rivalryId);
  if (!current) return { ok: false, problem: "not-found" };

  let foul = current.foul;
  if (input.foul !== undefined) {
    if (input.foul === null || input.foul === "") foul = null;
    else if (typeof input.foul === "string" && FOULS.includes(input.foul)) foul = input.foul as Foul;
    else return { ok: false, problem: "invalid" };
  }
  let black = current.blackOnBreak;
  if (input.blackOnBreak !== undefined) {
    if (input.blackOnBreak === null || input.blackOnBreak === "") black = null;
    else if (typeof input.blackOnBreak === "string" && BLACKS.includes(input.blackOnBreak)) black = input.blackOnBreak as BlackOnBreak;
    else return { ok: false, problem: "invalid" };
  }
  let roundsOn = current.roundsOn;
  let roundsPer = current.roundsPer;
  if (input.roundsRule !== undefined) {
    if (input.roundsRule === "per_game" || input.roundsRule === "per_night") {
      roundsOn = true;
      roundsPer = input.roundsRule === "per_night" ? "night" : "game";
    } else if (input.roundsRule === "off") roundsOn = false;
    else if (input.roundsRule === "on") roundsOn = true;
    else return { ok: false, problem: "invalid" };
  }
  let ownRules = current.ownRules;
  if (input.ownRules !== undefined) {
    const text = cleanFreeText(input.ownRules, RULES_MAX);
    if (text === "invalid") return { ok: false, problem: "invalid" };
    ownRules = text;
  }

  const unchanged = foul === current.foul && black === current.blackOnBreak && roundsOn === current.roundsOn && roundsPer === current.roundsPer && ownRules === current.ownRules;
  // Saving nothing new (or saving the defaults on a rivalry with none yet) writes nothing: "No house rules yet" stays true.
  if (unchanged) return { ok: true, rules: current };

  await db.query(
    `insert into house_rules (rivalry_id, foul, black_on_break, rounds_per, rounds_on, own_rules, changed_by)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (rivalry_id) do update
       set foul = excluded.foul, black_on_break = excluded.black_on_break, rounds_per = excluded.rounds_per,
           rounds_on = excluded.rounds_on, own_rules = excluded.own_rules, changed_by = excluded.changed_by, changed_at = now()`,
    [rivalryId, foul, black, roundsPer, roundsOn, ownRules, viewerId],
  );
  const rules = await getHouseRules(db, viewerId, rivalryId);
  return rules ? { ok: true, rules } : { ok: false, problem: "not-found" };
}

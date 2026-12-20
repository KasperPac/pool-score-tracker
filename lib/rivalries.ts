import type { Db } from "./db";
import { isUuid } from "./validate";

export interface Rivalry {
  id: string;
  rivalName: string;
  rivalJoined: boolean;
  /** 1 when the viewer started the rivalry (red mark), 2 when the viewer joined it (yellow). */
  viewerSeat: 1 | 2;
}

interface RivalryRow {
  id: string;
  rival_name: string;
  player_2_id: string | null;
  viewer_seat: 1 | 2;
}

// The access rule for rivalries: a player is one of the two players, or the rivalry doesn't exist for them.
// Every read of rivalry data goes through a function here that takes the viewer's id; later parts
// (games, venues, scores) add their queries to this file and keep the same shape.
const VISIBLE = `(r.player_1_id = $1 or r.player_2_id = $1)`;
const COLUMNS = `r.id, r.rival_name, r.player_2_id, case when r.player_1_id = $1 then 1 else 2 end as viewer_seat`;

function toRivalry(row: RivalryRow): Rivalry {
  return { id: row.id, rivalName: row.rival_name, rivalJoined: row.player_2_id !== null, viewerSeat: row.viewer_seat };
}

export async function listRivalries(db: Db, viewerId: string): Promise<Rivalry[]> {
  const { rows } = await db.query<RivalryRow>(
    `select ${COLUMNS} from rivalries r where ${VISIBLE} order by r.created_at desc`,
    [viewerId],
  );
  return rows.map(toRivalry);
}

/** Null when the rivalry doesn't exist or the viewer isn't in it: the two cases look the same, on purpose. */
export async function getRivalry(db: Db, viewerId: string, rivalryId: string): Promise<Rivalry | null> {
  if (!isUuid(rivalryId)) return null;
  const { rows } = await db.query<RivalryRow>(
    `select ${COLUMNS} from rivalries r where r.id = $2 and ${VISIBLE}`,
    [viewerId, rivalryId],
  );
  return rows[0] ? toRivalry(rows[0]) : null;
}

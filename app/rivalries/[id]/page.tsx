import Link from "next/link";
import { LogGame } from "@/components/log-game";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";
import { dayLabel, utcDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { isGameType, wonByListLabel, type GameType } from "@/lib/game-options";
import { getScore, listLatestGames, listVenues, type GameRow } from "@/lib/games";
import { getRivalry } from "@/lib/rivalries";

export const metadata = { title: "Pool Score Tracker" };

const LATEST_GAMES = 25;

function stateLine(type: GameType, rivalName: string, you: number, rival: number): string {
  const games = you + rival;
  if (games === 0) return type === "9-ball" ? "No 9-ball games yet." : "No games yet. Tap who won the first one.";
  const after = `after ${games} ${games === 1 ? "game" : "games"}`;
  if (you === rival) return `Level ${after}`;
  return you > rival ? `You lead by ${you - rival} ${after}` : `${rivalName} leads by ${rival - you} ${after}`;
}

/** Games in the order they come, with a heading each time the day or the venue changes. */
function groupGames(games: GameRow[]): { key: string; day: string; venue: string; games: GameRow[] }[] {
  const groups: { key: string; day: string; venue: string; games: GameRow[] }[] = [];
  for (const game of games) {
    const last = groups.at(-1);
    if (last && last.day === game.playedOn && last.venue === game.venueName) last.games.push(game);
    else groups.push({ key: game.id, day: game.playedOn, venue: game.venueName, games: [game] });
  }
  return groups;
}

export default async function RivalryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const { id } = await params;
  const { type: typeParam } = await searchParams;
  const player = await requirePlayer(`/rivalries/${id}`);
  const rivalry = await getRivalry(db(), player.id, id);

  // Rule A1: no name, score, venue or game anywhere on this page, including the title and the top bar, unless the viewer is in the rivalry.
  if (!rivalry) {
    return (
      <>
        <TopBar action={{ href: "/account", label: "Account" }} />
        <main className="wrap">
          <div className="panel">
            <h1>You don’t have access to this rivalry</h1>
            <p>A rivalry is private to its two players. If a mate invited you, open the link they sent.</p>
            <Link className="btn" href="/rivalries">
              Your rivalries
            </Link>
          </div>
        </main>
      </>
    );
  }

  const type: GameType = isGameType(typeParam) ? typeParam : "8-ball";
  const [score, games, venues] = await Promise.all([
    getScore(db(), player.id, id, type),
    listLatestGames(db(), player.id, id, type, LATEST_GAMES),
    listVenues(db(), player.id, id),
  ]);
  const today = utcDay();
  const mine = rivalry.viewerSeat;
  const theirs = rivalry.viewerSeat === 1 ? 2 : 1;
  const sides = [
    { name: "You", seat: mine, count: score.you, behind: score.you < score.rival },
    { name: rivalry.rivalName, seat: theirs, count: score.rival, behind: score.rival < score.you },
  ];

  return (
    <>
      <TopBar
        back={{ href: "/rivalries", label: "Rivalries" }}
        title={`You v ${rivalry.rivalName}`}
        action={!rivalry.rivalJoined && rivalry.viewerSeat === 1 ? { href: `/rivalries/${id}/invite`, label: "Invite" } : { href: "/account", label: "Account" }}
      />
      <main className="wrap">
        <div className="desk">
          <div className="col">
            <nav className="switch" aria-label="Game type">
              <Link href={`/rivalries/${id}`} aria-current={type === "8-ball"}>
                8-ball
              </Link>
              <Link href={`/rivalries/${id}?type=9-ball`} aria-current={type === "9-ball"}>
                9-ball
              </Link>
            </nav>
            <section className="hero" aria-label="Score">
              {sides.map((side) => (
                <div key={side.seat} className={side.behind ? "side behind" : "side"}>
                  <span className="nm">
                    <i className={`mark p${side.seat}`} aria-hidden="true" />
                    <span>{side.name}</span>
                  </span>
                  <span className="num">{side.count}</span>
                </div>
              ))}
            </section>
            <p className="state">{stateLine(type, rivalry.rivalName, score.you, score.rival)}</p>
            <LogGame rivalryId={id} rivalName={rivalry.rivalName} viewerSeat={rivalry.viewerSeat} gameType={type} venues={venues} />
            {rivalry.rivalJoined ? null : (
              <div className="pending">
                <p>{`${rivalry.rivalName} hasn’t joined yet. You can log games now; ${rivalry.rivalName} sees them after joining.`}</p>
              </div>
            )}
            {games.length > 0 ? (
              <section className="sec">
                <h2>Latest games</h2>
                <ul className="games">
                  {groupGames(games).flatMap((group) => [
                    <li key={`${group.key}-day`} className="day">{`${dayLabel(group.day, today)}, ${group.venue}`}</li>,
                    ...group.games.map((game) => (
                      <li key={game.id} className={game.viewerWon ? "game mine" : "game theirs"}>
                        <div className="row">
                          <i className={`mark sm p${game.viewerWon ? mine : theirs}`} aria-hidden="true" />
                          <div>
                            <b>{game.viewerWon ? "You won" : `${rivalry.rivalName} won`}</b>
                            <small>{wonByListLabel(game.gameType, game.wonBy)}</small>
                          </div>
                        </div>
                      </li>
                    )),
                  ])}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}

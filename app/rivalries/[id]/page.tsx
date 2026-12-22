import Link from "next/link";
import { EditGame, LogGame } from "@/components/log-game";
import { AddedProvider, AddedSync, ChangedLine, HideWhenReset, OverrideSync } from "@/components/added-games";
import { LiveAllGames, LiveBreakdown, LiveHero, LiveState, LiveSwitch, HideWhenDeleted, PendingRows } from "@/components/live-score";
import { EditScore, ManageRivalry } from "@/components/rivalry-actions";
import { RivalryWatch } from "@/components/rivalry-watch";
import { hasTypedPart } from "@/components/score-view";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";
import { dayLabel, dayName, utcDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { isGameType, wonByListLabel, type GameType } from "@/lib/game-options";
import { lastGameType, listLatestGames, listVenues, type GameRow } from "@/lib/games";
import { getRivalry } from "@/lib/rivalries";
import { activitySignature, changedLine, getRivalryActivity } from "@/lib/rivalry-changes";
import { getBreakdown } from "@/lib/scores";

export const metadata = { title: "Pool Score Tracker" };
// Never cached: a game either player saves is in the other's next load (check 5).
export const dynamic = "force-dynamic";

const LATEST_GAMES = 5;

/** Games in the order they come, with a heading each time the day or the venue changes. */
function groupGames(games: GameRow[]): { key: string; day: string; venue: string | null; games: GameRow[] }[] {
  const groups: { key: string; day: string; venue: string | null; games: GameRow[] }[] = [];
  for (const game of games) {
    const last = groups.at(-1);
    if (last && last.day === game.playedOn && last.venue === game.venueName) last.games.push(game);
    else groups.push({ key: game.id, day: game.playedOn, venue: game.venueName, games: [game] });
  }
  return groups;
}

export default async function RivalryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string; all?: string }> }) {
  const { id } = await params;
  const { type: typeParam, all } = await searchParams;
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

  // The page opens on the type of the rivalry's last game (8-ball when there is none); a type in the address wins.
  const type: GameType = isGameType(typeParam) ? typeParam : ((await lastGameType(db(), player.id, id)) ?? "8-ball");
  const showAll = all === "1";
  // The other type's score comes too (its totals only, no names), so the page can move to it at the tap on the switch, before the address has changed.
  const other: GameType = type === "8-ball" ? "9-ball" : "8-ball";
  const [breakdown, games, venues, otherBreakdown, otherGames, activity] = await Promise.all([
    getBreakdown(db(), player.id, id, type),
    listLatestGames(db(), player.id, id, type, showAll ? null : LATEST_GAMES),
    listVenues(db(), player.id, id),
    getBreakdown(db(), player.id, id, other),
    listLatestGames(db(), player.id, id, other, showAll ? null : LATEST_GAMES),
    getRivalryActivity(db(), player.id, id),
  ]);
  const today = utcDay();
  const mine = rivalry.viewerSeat;
  const theirs = rivalry.viewerSeat === 1 ? 2 : 1;
  const score = breakdown.overall;
  const knownIds = games.map((game) => game.id);
  const change = activity?.changes[type] ?? null;
  const summary = (b: typeof breakdown) => ({ you: b.overall.you, rival: b.overall.rival, games: b.overall.games, typed: hasTypedPart(b.typedIn) });
  const knownIdsByType = { [type]: knownIds, [other]: otherGames.map((game) => game.id) } as Record<GameType, string[]>;

  return (
    <AddedProvider>
      <RivalryWatch rivalryId={id} signature={activity ? activitySignature(activity) : ""}>
      <AddedSync knownIds={knownIds} />
      <OverrideSync data={breakdown} />
      <TopBar
        back={{ href: "/rivalries", label: "Rivalries" }}
        title={`You v ${rivalry.rivalName}`}
        action={!rivalry.rivalJoined && rivalry.viewerSeat === 1 ? { href: `/rivalries/${id}/invite`, label: "Invite" } : { href: "/account", label: "Account" }}
      />
      <main className="wrap">
        <div className="desk">
          <div className="col">
            <LiveSwitch base={`/rivalries/${id}`} type={type} />
            <LiveHero type={type} breakdown={breakdown} otherOverall={otherBreakdown.overall} otherTypedIn={otherBreakdown.typedIn} knownIdsByType={knownIdsByType} viewerSeat={mine} rivalName={rivalry.rivalName} />
            <LiveState type={type} breakdown={breakdown} otherOverall={otherBreakdown.overall} otherTypedIn={otherBreakdown.typedIn} knownIdsByType={knownIdsByType} rivalName={rivalry.rivalName} />
            <ChangedLine type={type} line={change ? changedLine(change, today) : null} />
            <EditScore rivalryId={id} rivalName={rivalry.rivalName} viewerSeat={mine} type={type} breakdown={breakdown} otherOverall={otherBreakdown.overall} otherTypedIn={otherBreakdown.typedIn} knownIdsByType={knownIdsByType} />
            <LogGame rivalryId={id} rivalName={rivalry.rivalName} viewerSeat={rivalry.viewerSeat} gameType={type} venues={venues} />
            {score.games > 0 || hasTypedPart(breakdown.typedIn) ? (
              <HideWhenReset><Link className="more" href={`/rivalries/${id}/score${type === "9-ball" ? "?type=9-ball" : ""}`}>
                <span>See the full score</span>
                <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7.5 4l6 6-6 6" />
                </svg>
              </Link></HideWhenReset>
            ) : null}
            {rivalry.rivalJoined ? null : (
              <div className="pending">
                <p>{`${rivalry.rivalName} hasn’t joined yet. You can log games now; ${rivalry.rivalName} sees them after joining.`}</p>
              </div>
            )}
            <HideWhenReset>
            {games.length === 0 ? <PendingRows type={type} knownIds={knownIds} rivalName={rivalry.rivalName} viewerSeat={mine} today={today} empty /> : null}
            {games.length > 0 ? (
              <HideWhenDeleted ids={games.map((game) => game.id)}>
              <section className="sec">
                <h2>{showAll ? "All games" : "Latest games"}</h2>
                <ul className="games">
                  <PendingRows type={type} knownIds={knownIds} rivalName={rivalry.rivalName} viewerSeat={mine} today={today} />
                  {groupGames(games).flatMap((group) => [
                    <HideWhenDeleted key={`${group.key}-day`} ids={group.games.map((game) => game.id)}>
                      <li className="day">{group.venue ? `${dayLabel(group.day, today)}, ${group.venue}` : dayLabel(group.day, today)}</li>
                    </HideWhenDeleted>,
                    ...group.games.map((game) => (
                      <HideWhenDeleted key={game.id} ids={[game.id]}>
                      <li className={game.viewerWon ? "game mine" : "game theirs"}>
                        <EditGame
                          rivalryId={id}
                          rivalName={rivalry.rivalName}
                          viewerSeat={mine}
                          venues={venues}
                          game={{
                            id: game.id,
                            winner: game.viewerWon ? "me" : "rival",
                            gameType: game.gameType,
                            playedOn: game.playedOn,
                            venueId: game.venueId,
                            wonBy: game.wonBy,
                            loggedLine: `Logged by ${game.loggedBy === "you" ? "you" : rivalry.rivalName} on ${dayName(game.loggedOn)}.`,
                          }}
                        >
                          <i className={`mark sm p${game.viewerWon ? mine : theirs}`} aria-hidden="true" />
                          <div>
                            <b>{game.viewerWon ? "You won" : `${rivalry.rivalName} won`}</b>
                            <small>
                              {game.wonBy ? wonByListLabel(game.gameType, game.wonBy) : "Tap to add details"}
                              {game.editedBy ? `, edited by ${game.editedBy === "you" ? "you" : rivalry.rivalName}` : ""}
                            </small>
                          </div>
                        </EditGame>
                      </li>
                      </HideWhenDeleted>
                    )),
                  ])}
                </ul>
                {!showAll && score.games > games.length ? (
                  <LiveAllGames type={type} breakdown={breakdown} knownIds={knownIds} shown={games.length} href={`/rivalries/${id}?${type === "9-ball" ? "type=9-ball&" : ""}all=1`} />
                ) : null}
              </section>
              </HideWhenDeleted>
            ) : null}
            </HideWhenReset>
            <ManageRivalry rivalryId={id} rivalName={rivalry.rivalName} eight={summary(type === "8-ball" ? breakdown : otherBreakdown)} nine={summary(type === "9-ball" ? breakdown : otherBreakdown)} />
          </div>
          <div className="col wide-only">
            <LiveBreakdown type={type} breakdown={breakdown} otherOverall={otherBreakdown.overall} otherTypedIn={otherBreakdown.typedIn} knownIdsByType={knownIdsByType} />
          </div>
        </div>
      </main>
      </RivalryWatch>
    </AddedProvider>
  );
}

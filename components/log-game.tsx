"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { dayLabel, localDay } from "@/lib/dates";
import { GAME_TYPES, isGameType, summarySentence, wonByChoices, wonByListLabel, type GameType, type WonBy } from "@/lib/game-options";
import { DETAIL_NOT_SAVED, NOT_COUNTED, NOT_DELETED, NOT_SAVED, deleteGameRequest, editGameRequest, saveGame, type FailureReason } from "@/lib/save-game";
import { cleanVenueName, matchVenue } from "@/lib/venues";
import { useAddedStore, useShownTypeStore, type PendingGame } from "./added-games";
import { NoticeIcon } from "./notice-icon";
import { useUndo } from "./undo-bar";

interface SheetProps {
  rivalryId: string;
  rivalName: string;
  /** 1 or 2: the viewer's mark colour (starter red, joiner yellow). */
  viewerSeat: 1 | 2;
  /** The rivalry's venues, the one used last first. */
  venues: { id: string; name: string }[];
  /** What the sheet starts with. A game logged with one tap has no pub or way of winning chosen. */
  initial: { winner: Winner; type: GameType; day: string; venueId: string | null; wonBy: WonBy | null };
  /** The game, and the "Logged by ..." line at the end of the sheet. */
  gameId: string;
  loggedLine: string;
  opener: HTMLElement | null;
  onClose: () => void;
}

type Winner = "me" | "rival";
type Where = { kind: "list"; id: string | null } | { kind: "new" };

function Caret() {
  return (
    <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7.5l6 6 6-6" />
    </svg>
  );
}

/** The sheet for editing a game (spec screen 8). The pub and the way of winning are optional. It is mounted only while open. */
function GameSheet({ rivalryId, rivalName, viewerSeat, venues, initial, gameId, loggedLine, opener, onClose }: SheetProps) {
  const router = useRouter();
  const { showDeleted, showEdited } = useUndo();
  const ids = useId();
  const [winner, setWinner] = useState<Winner>(initial.winner);
  const [type, setType] = useState<GameType>(initial.type);
  const [today] = useState(() => localDay());
  const [day, setDay] = useState(initial.day);
  const [where, setWhere] = useState<Where>(initial.venueId || venues.length > 0 ? { kind: "list", id: initial.venueId } : { kind: "new" });
  const [newName, setNewName] = useState("");
  const [venueError, setVenueError] = useState(false);
  const [wonBy, setWonBy] = useState<WonBy | null>(initial.wonBy);
  const [saving, setSaving] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [failure, setFailure] = useState<FailureReason | null>(null);
  const [dayError, setDayError] = useState(false);
  const scrim = useRef<HTMLDivElement | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);

  function close() {
    onClose();
  }

  // While the sheet is open the page behind can't be reached, and focus starts in the sheet.
  useEffect(() => {
    const behind = [...document.body.children].filter((element) => element !== scrim.current && element.tagName !== "SCRIPT" && !element.hasAttribute("inert"));
    for (const element of behind) element.setAttribute("inert", "");
    document.body.classList.add("has-sheet");
    heading.current?.focus();
    return () => {
      for (const element of behind) element.removeAttribute("inert");
      document.body.classList.remove("has-sheet");
      // Only now is the page reachable again, so focus goes back to the button that opened the sheet.
      opener?.focus();
    };
  }, [opener]);

  const opponent = winner === "me" ? rivalName : "You";
  const winnerName = winner === "me" ? "You" : rivalName;
  const chosenVenue = where.kind === "list" ? venues.find((venue) => venue.id === where.id)?.name ?? null : cleanVenueName(newName);
  const summary = summarySentence({ winner: winnerName, opponent, type, venue: chosenVenue, wonBy });

  function changeType(value: string) {
    if (!isGameType(value) || value === type) return;
    setType(value);
    setWonBy(null); // the two games have different lists, so a chosen way to win doesn't carry over
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!day || day > today) {
      setDayError(true);
      return;
    }
    let venue: { venueId: string | null; venueName?: string };
    if (where.kind === "list") {
      venue = { venueId: where.id };
    } else {
      const same = matchVenue(venues, newName);
      const name = cleanVenueName(newName);
      if (same) {
        // Capitals and spacing don't make a second venue: the listed one is used instead.
        setWhere({ kind: "list", id: same.id });
        venue = { venueId: same.id };
      } else if (name) {
        venue = { venueId: null, venueName: name };
      } else if (newName.trim()) {
        setVenueError(true);
        return;
      } else {
        venue = { venueId: null }; // no pub is fine
      }
    }
    setSaving(true);
    setFailure(null);
    setDeleteFailed(false);
    const payload = { winner, gameType: type, wonBy, playedOn: day, ...venue };
    const result = await editGameRequest(rivalryId, gameId, payload);
    setSaving(false);
    if (!result.ok) {
      setFailure(result.reason);
      return;
    }
    onClose();
    // Undo of an edit puts the details the sheet opened with back, empty ones included.
    showEdited(rivalryId, gameId, { winner: initial.winner, gameType: initial.type, wonBy: initial.wonBy, playedOn: initial.day, venueId: initial.venueId });
    if (type !== initial.type) router.push(`/rivalries/${rivalryId}?type=${type}`);
  }

  async function remove() {
    if (saving) return;
    setSaving(true);
    setFailure(null);
    const result = await deleteGameRequest(rivalryId, gameId);
    setSaving(false);
    if (!result.ok) {
      setDeleteFailed(true);
      setFailure(result.reason);
      return;
    }
    onClose();
    showDeleted({ rivalryId, gameId, gameType: initial.type, winner: initial.winner, venueId: initial.venueId, wonBy: initial.wonBy });
  }

  const mark = (seat: 1 | 2) => <i className={`mark p${seat}`} aria-hidden="true" />;
  const rivalSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  const failureText = failure ? (deleteFailed ? NOT_DELETED[failure] : NOT_SAVED[failure]) : null;

  return createPortal(
            <div className="scrim" ref={scrim} onKeyDown={(event) => (event.key === "Escape" ? close() : undefined)}>
              <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={`${ids}-title`}>
                <form onSubmit={submit} noValidate>
                  <div className="top">
                    <h2 id={`${ids}-title`} ref={heading} tabIndex={-1}>
                      Edit game
                    </h2>
                    <button type="button" className="quiet" onClick={close}>
                      Cancel
                    </button>
                  </div>
                  <div className="body" tabIndex={0} role="group" aria-label="Game details">
                    <h3 id={`${ids}-who`}>Who won?</h3>
                    <div className="two" role="group" aria-labelledby={`${ids}-who`}>
                      <button type="button" className="winner" aria-pressed={winner === "me"} onClick={() => setWinner("me")}>
                        {mark(viewerSeat)}
                        <span className="txt">
                          <span>You</span>
                        </span>
                      </button>
                      <button type="button" className="winner" aria-pressed={winner === "rival"} onClick={() => setWinner("rival")}>
                        {mark(rivalSeat)}
                        <span className="txt">
                          <span>{rivalName}</span>
                        </span>
                      </button>
                    </div>
                    <h3 id={`${ids}-when`} className="vh">
                      When and what
                    </h3>
                    <div className="chips" role="group" aria-labelledby={`${ids}-when`}>
                      <label className="chip">
                        <span>{dayLabel(day, today)}</span>
                        <Caret />
                        <input
                          className="native"
                          type="date"
                          value={day}
                          max={today}
                          required
                          aria-label={`Date: ${dayLabel(day, today)}`}
                          aria-invalid={dayError ? true : undefined}
                          aria-describedby={dayError ? `${ids}-day-d` : undefined}
                          onChange={(event) => {
                            if (event.target.value) setDay(event.target.value);
                            setDayError(false);
                          }}
                        />
                      </label>
                      <label className="chip">
                        <span>{type}</span>
                        <Caret />
                        <select className="native" value={type} aria-label={`Game type: ${type}`} onChange={(event) => changeType(event.target.value)}>
                          {GAME_TYPES.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {dayError ? (
                      <p className="err" id={`${ids}-day-d`} role="alert">
                        <NoticeIcon />
                        <span>A game can’t be logged for a day that hasn’t happened yet. Pick today or an earlier day.</span>
                      </p>
                    ) : null}
                    <h3 id={`${ids}-where`}>Where?</h3>
                    {venues.length > 0 && where.kind === "list" ? (
                      <div className="chips" role="group" aria-labelledby={`${ids}-where`}>
                        {venues.map((venue) => (
                          <button key={venue.id} type="button" className="chip" aria-pressed={where.id === venue.id} onClick={() => setWhere({ kind: "list", id: where.id === venue.id ? null : venue.id })}>
                            <span>{venue.name}</span>
                          </button>
                        ))}
                        <button type="button" className="chip" aria-pressed="false" onClick={() => setWhere({ kind: "new" })}>
                          <span>+ New venue</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="field">
                          <label htmlFor={`${ids}-venue`}>New venue</label>
                          <input
                            id={`${ids}-venue`}
                            name="venue"
                            type="text"
                            autoComplete="off"
                            maxLength={80}
                            value={newName}
                            aria-invalid={venueError ? true : undefined}
                            aria-describedby={venueError ? `${ids}-venue-d` : undefined}
                            onChange={(event) => {
                              setNewName(event.target.value);
                              setVenueError(false);
                            }}
                          />
                          {venueError ? (
                            <p className="err" id={`${ids}-venue-d`} role="alert">
                              <NoticeIcon />
                              <span>Type the venue’s name, or pick one from the list.</span>
                            </p>
                          ) : null}
                        </div>
                        {venues.length > 0 ? (
                          <button
                            type="button"
                            className="quiet"
                            onClick={() => {
                              setWhere({ kind: "list", id: venues[0].id });
                              setVenueError(false);
                            }}
                          >
                            Pick from the list
                          </button>
                        ) : null}
                      </>
                    )}
                    <h3 id={`${ids}-how`}>How was it won?</h3>
                    <div className="chips" role="group" aria-labelledby={`${ids}-how`}>
                      {wonByChoices(type, opponent).map((choice) => (
                        <button key={choice.code} type="button" className="chip" aria-pressed={wonBy === choice.code} onClick={() => setWonBy(wonBy === choice.code ? null : choice.code)}>
                          <span>{choice.label}</span>
                        </button>
                      ))}
                    </div>
                    {loggedLine ? <p className="logged">{loggedLine}</p> : null}
                  </div>
                  <div className="foot">
                    <p className="sum" aria-live="polite">
                      {summary}
                    </p>
                    {failureText ? (
                      <div className="notice" role="alert">
                        <NoticeIcon />
                        <div>
                          <b>{failureText.bold}</b>
                          {failureText.rest}
                        </div>
                      </div>
                    ) : null}
                    <div className="pair">
                      <button type="button" className="btn second" aria-disabled={saving ? true : undefined} onClick={remove}>
                        Delete game
                      </button>
                      <button type="submit" className="btn" aria-disabled={saving ? true : undefined}>
                        {failure && !deleteFailed ? "Try again" : saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>,
  document.body,
  );
}

interface Props {
  rivalryId: string;
  rivalName: string;
  viewerSeat: 1 | 2;
  /** The type the switch shows: a tap logs this one. */
  gameType: GameType;
  venues: { id: string; name: string }[];
}

/** The game the details block belongs to: the last one tapped. */
interface Current {
  key: string;
  winner: Winner;
  type: GameType;
  venueId: string | null;
  venueName: string | null;
  wonBy: WonBy | null;
  /** Something was chosen in the details, so the line reads "Saved: ..." instead of the invitation. */
  touched: boolean;
  failure: FailureReason | null;
  /** Which detail the last background save could not store. */
  detailFailed: "game type" | "pub" | "how it was won" | null;
  /** Why that detail was not stored. */
  detailReason: FailureReason | null;
  detailSaving: boolean;
  /** Details chosen whose save has not returned yet: the line says "Saving…" until it is 0. */
  pending: number;
}

const DOUBLE_TAP_MS = 1000;

/** "Saved: 8-ball at The Royal, clean black." with only the parts chosen. */
function savedLine(game: Current, venueName: string | null): string {
  const way = game.wonBy ? `, ${wonByListLabel(game.type, game.wonBy).toLowerCase()}` : "";
  return `Saved: ${game.type}${venueName ? ` at ${venueName}` : ""}${way}.`;
}

/**
 * The two winner buttons on the rivalry page (PST-1b). One tap counts the game on screen at once and saves it in the
 * background; the details (type, pub, how it was won) show underneath on the same page and are all optional.
 */
export function LogGame({ rivalryId, rivalName, viewerSeat, gameType, venues }: Props) {
  const router = useRouter();
  const { refresh } = useUndo();
  const [, setAdded] = useAddedStore();
  const [, setShownType] = useShownTypeStore();
  const [current, setCurrent] = useState<Current | null>(null);
  const [newVenue, setNewVenue] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const ids = useId();
  const latest = useRef<Current | null>(null);
  const saves = useRef(new Map<string, Promise<string | null>>());
  const undone = useRef(new Set<string>());
  const lastTap = useRef<{ winner: Winner; at: number } | null>(null);
  const buttons = useRef<Record<Winner, HTMLButtonElement | null>>({ me: null, rival: null });
  const lastWinner = useRef<Winner>("me");
  const failedDetail = useRef<Current["detailFailed"]>(null);
  /** The type change the last failed save was for, so "Try again" asks for it again. */
  const failedType = useRef<{ type: GameType; wonBy: WonBy | null } | null>(null);
  const playedOnOf = useRef(new Map<string, string>());
  const gameIdOf = useRef(new Map<string, string>());
  // Details and Undo for one game go one after another, so a choice never reaches the server before the game does.
  const chain = useRef<Promise<void>>(Promise.resolve());
  const rivalSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  const mark = (seat: 1 | 2) => <i className={`mark p${seat}`} aria-hidden="true" />;

  function set(next: Current | null) {
    latest.current = next;
    setCurrent(next);
  }

  function patchCurrent(key: string, patch: Partial<Current>) {
    if (latest.current?.key === key) set({ ...latest.current, ...patch });
  }

  const addToScore = (game: Current, playedOn: string) =>
    setAdded((list) => [...list.filter((entry) => entry.key !== game.key), { key: game.key, gameId: null, playedOn, gameType: game.type, winner: game.winner, venueId: game.venueId, venueName: game.venueName, wonBy: game.wonBy }]);
  const removeFromScore = (key: string) => setAdded((list) => list.filter((entry) => entry.key !== key));
  /**
   * The page's refresh drops a saved game from the overlay once the server's numbers for its type hold it, so a type change
   * after that puts it back, counted into the new type until that type's own server data has it (the overlay counts it once).
   */
  const moveScore = (game: Current, playedOn: string) =>
    setAdded((list) => {
      const entry: PendingGame = { key: game.key, gameId: gameIdOf.current.get(game.key) ?? null, playedOn, gameType: game.type, winner: game.winner, venueId: game.venueId, venueName: game.venueName, wonBy: game.wonBy };
      return list.some((item) => item.key === game.key) ? list.map((item) => (item.key === game.key ? { ...item, ...entry, gameId: item.gameId ?? entry.gameId } : item)) : [...list, entry];
    });
  const updateScore = (key: string, patch: Partial<PendingGame>) => setAdded((list) => list.map((entry) => (entry.key === key ? { ...entry, ...patch } : entry)));

  /** Sends the game; the same key every time, so a retry after a lost answer never counts it twice. */
  function send(game: Current, playedOn: string) {
    const saved = (async () => {
      const result = await saveGame(rivalryId, { winner: game.winner, gameType: game.type, playedOn, saveKey: game.key });
      if (!result.ok || !result.gameId) {
        // Not saved: the point goes back off the score, and the player is told.
        removeFromScore(game.key);
        patchCurrent(game.key, { failure: result.ok ? "server" : result.reason });
        return null;
      }
      gameIdOf.current.set(game.key, result.gameId);
      updateScore(game.key, { gameId: result.gameId });
      if (undone.current.has(game.key)) {
        await deleteGameRequest(rivalryId, result.gameId);
        removeFromScore(game.key);
        refresh();
        return null;
      }
      const now = latest.current?.key === game.key ? latest.current : null;
      if (now && (now.venueId || now.venueName || now.wonBy)) await saveDetails(game.key, result.gameId, now, playedOn);
      refresh();
      return result.gameId;
    })();
    saves.current.set(game.key, saved);
    return saved;
  }

  async function saveDetails(key: string, gameId: string, game: Current, playedOn: string): Promise<boolean> {
    patchCurrent(key, { detailSaving: true, detailFailed: null, detailReason: null });
    const result = await editGameRequest(rivalryId, gameId, {
      winner: game.winner,
      gameType: game.type,
      wonBy: game.wonBy,
      venueId: game.venueId,
      ...(game.venueName ? { venueName: game.venueName } : {}),
      playedOn,
      fill: true,
    });
    if (!result.ok) {
      patchCurrent(key, { detailSaving: false, detailFailed: failedDetail.current, detailReason: result.reason });
      return false;
    }
    patchCurrent(key, { detailSaving: false, detailFailed: null });
    return true;
  }

  function tap(winner: Winner) {
    const now = Date.now();
    // A fumbled double tap on the same button counts once; two taps a second apart are two games.
    if (lastTap.current && lastTap.current.winner === winner && now - lastTap.current.at < DOUBLE_TAP_MS) return;
    lastTap.current = { winner, at: now };
    lastWinner.current = winner;
    const game: Current = { key: crypto.randomUUID(), winner, type: gameType, venueId: null, venueName: null, wonBy: null, touched: false, failure: null, detailFailed: null, detailReason: null, detailSaving: false, pending: 0 };
    const playedOn = localDay();
    playedOnOf.current.set(game.key, playedOn);
    set(game);
    setNewVenue(null);
    addToScore(game, playedOn);
    setAnnounce(`${winner === "me" ? "Your" : `${rivalName}’s`} win is counted.`);
    void send(game, playedOn);
  }

  function retry() {
    const game = latest.current;
    if (!game) return;
    const playedOn = playedOnOf.current.get(game.key) ?? localDay();
    set({ ...game, failure: null });
    addToScore(game, playedOn);
    void send(game, playedOn);
  }

  /** One detail changed: show it at once, save it in the background once the game itself has been saved. */
  function choose(patch: Partial<Pick<Current, "type" | "venueId" | "venueName" | "wonBy">>, which: NonNullable<Current["detailFailed"]>) {
    const game = latest.current;
    if (!game || game.failure) return;
    const next = { ...game, ...patch, touched: true, pending: game.pending + 1 };
    set(next);
    // The switch and the score move to the new type at once, with the game in it; a failed save puts both back (below).
    const playedOn = playedOnOf.current.get(game.key) ?? localDay();
    moveScore(next, playedOn);
    if (patch.type && patch.type !== game.type) {
      setShownType(patch.type);
      router.replace(`/rivalries/${rivalryId}${patch.type === "9-ball" ? "?type=9-ball" : ""}`, { scroll: false });
    }
    failedDetail.current = which;
    chain.current = chain.current.then(async () => {
      const gameId = await saves.current.get(game.key);
      const ok = gameId && !undone.current.has(game.key) ? await saveDetails(game.key, gameId, latest.current?.key === game.key ? latest.current : next, playedOn) : false;
      if (latest.current?.key === game.key) {
        patchCurrent(game.key, { pending: Math.max(0, latest.current.pending - 1) });
        if (!ok && patch.type && patch.type !== game.type && latest.current.type === patch.type && !undone.current.has(game.key)) {
          failedType.current = { type: patch.type, wonBy: patch.wonBy ?? null };
          patchCurrent(game.key, { type: game.type, wonBy: game.wonBy });
          updateScore(game.key, { gameType: game.type, wonBy: game.wonBy });
          setShownType(game.type);
          router.replace(`/rivalries/${rivalryId}${game.type === "9-ball" ? "?type=9-ball" : ""}`, { scroll: false });
        }
      }
      if (ok) refresh();
    });
  }

  // A pub just typed joins the list once the page has refreshed: the chip for it shows as chosen, as the "Saved" line says.
  useEffect(() => {
    const game = latest.current;
    if (!game || game.venueId || !game.venueName) return;
    const same = matchVenue(venues, game.venueName);
    if (same) {
      set({ ...game, venueId: same.id, venueName: null });
      updateScore(game.key, { venueId: same.id, venueName: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venues]);

  function retryDetail() {
    const game = latest.current;
    if (!game) return;
    if (game.detailFailed === "game type" && failedType.current) choose({ type: failedType.current.type, wonBy: failedType.current.wonBy }, "game type");
    else choose({}, game.detailFailed ?? "pub");
  }

  function undo() {
    const game = latest.current;
    if (!game) return;
    undone.current.add(game.key);
    removeFromScore(game.key);
    set(null);
    setAnnounce("Game taken back out.");
    buttons.current[lastWinner.current]?.focus();
    chain.current = chain.current.then(async () => {
      const gameId = await saves.current.get(game.key);
      // A save still in flight is deleted by its own continuation (send); one that already returned is deleted here.
      if (gameId) {
        await deleteGameRequest(rivalryId, gameId);
        refresh();
      }
    });
  }

  function addVenue() {
    const name = cleanVenueName(newVenue ?? "");
    if (!name) return;
    const same = matchVenue(venues, name);
    if (same) choose({ venueId: same.id, venueName: null }, "pub");
    else choose({ venueId: null, venueName: name }, "pub");
    setNewVenue(null);
  }

  const opponent = current?.winner === "me" ? rivalName : "You";
  const who = current ? (current.winner === "me" ? "Your win" : `${rivalName}’s win`) : "";
  const typedVenue = current?.venueName && !matchVenue(venues, current.venueName) ? current.venueName : null;
  const chosenVenueName = current?.venueId ? venues.find((venue) => venue.id === current.venueId)?.name ?? null : current?.venueName ?? null;
  const failed = current?.failure ? NOT_COUNTED[current.failure] : null;
  const detailWords = { "game type": "the game type", pub: "the pub", "how it was won": "how it was won" } as const;

  return (
    <>
      <div className="two" role="group" aria-label="Log a game">
        <button type="button" className="winner" ref={(element) => { buttons.current.me = element; }} onClick={() => tap("me")}>
          {mark(viewerSeat)}
          <span className="txt">
            <span>I won</span>
          </span>
        </button>
        <button type="button" className="winner" ref={(element) => { buttons.current.rival = element; }} onClick={() => tap("rival")}>
          {mark(rivalSeat)}
          <span className="txt">
            <span>{rivalName}</span>
            <span>won</span>
          </span>
        </button>
      </div>
      <p className="vh" role="status" aria-live="polite">
        {announce}
      </p>
      {current && failed ? (
        <div className="failed">
          <div className="notice" role="alert">
            <NoticeIcon />
            <div>
              <b>{failed.bold}</b> {failed.rest(who)}
            </div>
          </div>
          <button type="button" className="btn second" onClick={retry}>
            Try again
          </button>
        </div>
      ) : null}
      {current && !failed ? (
        <section className="details" aria-labelledby={`${ids}-head`}>
          <div className="head">
            <div>
              <b id={`${ids}-head`}>{`${who} is counted.`}</b>
              <p aria-live="polite">
                {current.detailFailed && !current.detailSaving ? (
                  <>
                    {`Couldn’t save ${detailWords[current.detailFailed]}. ${DETAIL_NOT_SAVED[current.detailReason ?? "server"]} `}
                    <button type="button" className="link inline" onClick={retryDetail}>
                      Try again
                    </button>
                  </>
                ) : current.detailSaving || current.pending > 0 ? (
                  "Saving…"
                ) : current.touched ? (
                  savedLine(current, chosenVenueName)
                ) : (
                  "Add details if you like. You can skip them."
                )}
              </p>
            </div>
            <div className="acts">
              <button type="button" className="quiet" onClick={undo}>
                Undo
              </button>
              <button type="button" className="quiet" onClick={() => set(null)}>
                Done
              </button>
            </div>
          </div>
          <h3 id={`${ids}-type`}>Game</h3>
          <div className="chips" role="group" aria-labelledby={`${ids}-type`}>
            {GAME_TYPES.map((name) => (
              <button key={name} type="button" className="chip" aria-pressed={current.type === name} onClick={() => (current.type === name ? undefined : choose({ type: name, wonBy: null }, "game type"))}>
                <span>{name}</span>
              </button>
            ))}
          </div>
          <h3 id={`${ids}-where`}>Where?</h3>
          {newVenue === null ? (
            <div className="chips" role="group" aria-labelledby={`${ids}-where`}>
              {venues.map((venue) => (
                <button key={venue.id} type="button" className="chip" aria-pressed={current.venueId === venue.id} onClick={() => choose({ venueId: current.venueId === venue.id ? null : venue.id, venueName: null }, "pub")}>
                  <span>{venue.name}</span>
                </button>
              ))}
              {typedVenue ? (
                <button type="button" className="chip" aria-pressed="true" onClick={() => choose({ venueName: null }, "pub")}>
                  <span>{typedVenue}</span>
                </button>
              ) : null}
              <button type="button" className="chip" aria-pressed="false" onClick={() => setNewVenue("")}>
                <span>+ New venue</span>
              </button>
            </div>
          ) : (
            <>
              <div className="field">
                <label htmlFor={`${ids}-venue`}>New venue</label>
                <div className="add">
                  <input
                    id={`${ids}-venue`}
                    name="venue"
                    type="text"
                    autoComplete="off"
                    maxLength={80}
                    value={newVenue}
                    onChange={(event) => setNewVenue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addVenue();
                      }
                    }}
                  />
                  <button type="button" className="btn second" onClick={addVenue}>
                    Add
                  </button>
                </div>
              </div>
              <button type="button" className="quiet" onClick={() => setNewVenue(null)}>
                Pick from the list
              </button>
            </>
          )}
          <h3 id={`${ids}-how`}>How was it won?</h3>
          <div className="chips" role="group" aria-labelledby={`${ids}-how`}>
            {wonByChoices(current.type, opponent).map((choice) => (
              <button key={choice.code} type="button" className="chip" aria-pressed={current.wonBy === choice.code} onClick={() => choose({ wonBy: current.wonBy === choice.code ? null : choice.code }, "how it was won")}>
                <span>{choice.label}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

interface EditProps extends Omit<Props, "gameType"> {
  game: { id: string; winner: Winner; gameType: GameType; playedOn: string; venueId: string | null; wonBy: WonBy | null; loggedLine: string };
  /** The row's own content: the mark, who won and how. */
  children: ReactNode;
}

/** A game's row on the rivalry page: tapping it opens the same sheet, filled in (spec screen 8). */
export function EditGame({ rivalryId, rivalName, viewerSeat, venues, game, children }: EditProps) {
  const [button, setButton] = useState<HTMLElement | null>(null);
  return (
    <>
      <button type="button" className="row" onClick={(event) => setButton(event.currentTarget)}>
        {children}
      </button>
      {button ? (
        <GameSheet
          rivalryId={rivalryId}
          rivalName={rivalName}
          viewerSeat={viewerSeat}
          venues={venues}
          initial={{ winner: game.winner, type: game.gameType, day: game.playedOn, venueId: game.venueId, wonBy: game.wonBy }}
          gameId={game.id}
          loggedLine={game.loggedLine}
          opener={button}
          onClose={() => setButton(null)}
        />
      ) : null}
    </>
  );
}

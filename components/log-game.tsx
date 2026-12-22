"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { dayLabel, localDay } from "@/lib/dates";
import { GAME_TYPES, isGameType, summarySentence, wonByChoices, type GameType, type WonBy } from "@/lib/game-options";
import { NOT_DELETED, NOT_SAVED, deleteGameRequest, editGameRequest, saveGame, type FailureReason } from "@/lib/save-game";
import { cleanVenueName, matchVenue } from "@/lib/venues";
import { NoticeIcon } from "./notice-icon";
import { useUndo } from "./undo-bar";

interface SheetProps {
  mode: "log" | "edit";
  rivalryId: string;
  rivalName: string;
  /** 1 or 2: the viewer's mark colour (starter red, joiner yellow). */
  viewerSeat: 1 | 2;
  /** The game type of the page the sheet opened on. */
  gameType: GameType;
  /** The rivalry's venues, the one used last first. */
  venues: { id: string; name: string }[];
  /** What the sheet starts with. A new game has no way of winning chosen yet. */
  initial: { winner: Winner; type: GameType; day: string | null; venueId: string | null; wonBy: WonBy | null };
  /** Edit only: the game, and the "Logged by ..." line at the end of the sheet. */
  gameId?: string;
  loggedLine?: string;
  opener: HTMLElement | null;
  onClose: () => void;
}

type Winner = "me" | "rival";
type Where = { kind: "list"; id: string } | { kind: "new" };

function Caret() {
  return (
    <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7.5l6 6 6-6" />
    </svg>
  );
}

/** The sheet for logging a game (spec screen 6) and for editing one (screen 8): the same sheet, filled in. It is mounted only while open. */
function GameSheet({ mode, rivalryId, rivalName, viewerSeat, gameType, venues, initial, gameId, loggedLine, opener, onClose }: SheetProps) {
  const router = useRouter();
  const { showDeleted, showSaved, showEdited } = useUndo();
  const ids = useId();
  const [winner, setWinner] = useState<Winner>(initial.winner);
  const [type, setType] = useState<GameType>(initial.type);
  const [today] = useState(() => localDay());
  const [day, setDay] = useState(initial.day ?? today);
  const [where, setWhere] = useState<Where>(initial.venueId ? { kind: "list", id: initial.venueId } : { kind: "new" });
  const [newName, setNewName] = useState("");
  const [venueError, setVenueError] = useState(false);
  const [wonBy, setWonBy] = useState<WonBy | null>(initial.wonBy);
  const [saving, setSaving] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [failure, setFailure] = useState<FailureReason | null>(null);
  const [dayError, setDayError] = useState(false);
  // One key for this sheet: every attempt sends it, so a lost answer followed by "Try again" never logs the game twice.
  const [saveKey] = useState(() => crypto.randomUUID());
  const scrim = useRef<HTMLDivElement | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const edit = mode === "edit";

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
    let venue: { venueId?: string; venueName?: string };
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
        venue = { venueName: name };
      } else {
        setVenueError(true);
        return;
      }
    }
    if (!wonBy) return; // the foot already says "Pick how it was won."
    setSaving(true);
    setFailure(null);
    setDeleteFailed(false);
    const payload = { winner, gameType: type, wonBy, playedOn: day, ...venue };
    const result = edit && gameId ? await editGameRequest(rivalryId, gameId, payload) : await saveGame(rivalryId, { ...payload, saveKey });
    setSaving(false);
    if (!result.ok) {
      setFailure(result.reason);
      return;
    }
    onClose();
    const savedId = edit ? gameId : result.gameId;
    if (savedId) {
      // Undo of an edit puts the details the sheet opened with back.
      if (edit && initial.wonBy && initial.day && initial.venueId) showEdited(rivalryId, savedId, { winner: initial.winner, gameType: initial.type, wonBy: initial.wonBy, playedOn: initial.day, venueId: initial.venueId });
      else if (!edit) showSaved(rivalryId, savedId);
      else router.refresh();
    }
    if (type !== gameType) router.push(`/rivalries/${rivalryId}?type=${type}`);
    else if (!savedId) router.refresh();
  }

  async function remove() {
    if (saving || !gameId) return;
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
    if (initial.wonBy && initial.venueId) showDeleted({ rivalryId, gameId, gameType: initial.type, winner: initial.winner, venueId: initial.venueId, wonBy: initial.wonBy });
    else router.refresh();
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
                      {edit ? "Edit game" : "Log a game"}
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
                          <button key={venue.id} type="button" className="chip" aria-pressed={where.id === venue.id} onClick={() => setWhere({ kind: "list", id: venue.id })}>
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
                        <button key={choice.code} type="button" className="chip" aria-pressed={wonBy === choice.code} onClick={() => setWonBy(choice.code)}>
                          <span>{choice.label}</span>
                        </button>
                      ))}
                    </div>
                    {loggedLine ? <p className="logged">{loggedLine}</p> : null}
                  </div>
                  <div className="foot">
                    <p className={summary.complete ? "sum" : "sum todo"} aria-live="polite">
                      {summary.text}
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
                    {edit ? (
                      <div className="pair">
                        <button type="button" className="btn second" aria-disabled={saving ? true : undefined} onClick={remove}>
                          Delete game
                        </button>
                        <button type="submit" className="btn" aria-disabled={saving ? true : undefined}>
                          {failure && !deleteFailed ? "Try again" : saving ? "Saving…" : "Save changes"}
                        </button>
                      </div>
                    ) : (
                      <button type="submit" className="btn" aria-disabled={saving ? true : undefined}>
                        {failure ? "Try again" : saving ? "Saving…" : "Save game"}
                      </button>
                    )}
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
  gameType: GameType;
  venues: { id: string; name: string }[];
}

/** The two winner buttons on the rivalry page, and the sheet they open. */
export function LogGame({ rivalryId, rivalName, viewerSeat, gameType, venues }: Props) {
  const [opened, setOpened] = useState<{ winner: Winner; button: HTMLElement } | null>(null);
  const rivalSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  const mark = (seat: 1 | 2) => <i className={`mark p${seat}`} aria-hidden="true" />;
  return (
    <>
      <div className="two" role="group" aria-label="Log a game">
        <button type="button" className="winner" onClick={(event) => setOpened({ winner: "me", button: event.currentTarget })}>
          {mark(viewerSeat)}
          <span className="txt">
            <span>I won</span>
          </span>
        </button>
        <button type="button" className="winner" onClick={(event) => setOpened({ winner: "rival", button: event.currentTarget })}>
          {mark(rivalSeat)}
          <span className="txt">
            <span>{rivalName}</span>
            <span>won</span>
          </span>
        </button>
      </div>
      {opened ? (
        <GameSheet
          mode="log"
          rivalryId={rivalryId}
          rivalName={rivalName}
          viewerSeat={viewerSeat}
          gameType={gameType}
          venues={venues}
          // The sheet opens at the venue of the last game, so a game at the same pub is three taps.
          initial={{ winner: opened.winner, type: gameType, day: null, venueId: venues[0]?.id ?? null, wonBy: null }}
          opener={opened.button}
          onClose={() => setOpened(null)}
        />
      ) : null}
    </>
  );
}

interface EditProps extends Omit<Props, "gameType"> {
  game: { id: string; winner: Winner; gameType: GameType; playedOn: string; venueId: string; wonBy: WonBy; loggedLine: string };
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
          mode="edit"
          rivalryId={rivalryId}
          rivalName={rivalName}
          viewerSeat={viewerSeat}
          gameType={game.gameType}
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

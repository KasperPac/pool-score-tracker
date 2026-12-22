"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { GameType } from "@/lib/game-options";
import { deleteRivalryRequest, notDone, resetRequest, typedScoreRequest } from "@/lib/rivalry-requests";
import { changedLine, confirmationItem, parseScoreNumber } from "@/lib/rivalry-changes";
import type { FailureReason } from "@/lib/save-game";
import { utcDay } from "@/lib/dates";
import { useOverrideStore } from "./added-games";
import { useLiveShown } from "./live-score";
import { NoticeIcon } from "./notice-icon";
import { useUndo } from "./undo-bar";

// PST-1c: "Edit score", and the "This rivalry" section (Reset to 0–0, Delete rivalry). All three open the log-a-game
// sheet's own pattern: the page behind can't be reached, focus stays inside, Escape closes, and focus goes back to the
// control that opened it.

interface Scores {
  type: GameType;
  breakdown: Parameters<typeof useLiveShown>[0]["breakdown"];
  otherOverall: Parameters<typeof useLiveShown>[0]["otherOverall"];
  otherTypedIn: Parameters<typeof useLiveShown>[0]["otherTypedIn"];
  knownIdsByType: Record<GameType, string[]>;
}

interface Common {
  rivalryId: string;
  rivalName: string;
  viewerSeat: 1 | 2;
}

/** Holds the page behind the sheet (inert) while it is open, and gives focus back to what opened it. */
function useSheet(scrim: RefObject<HTMLDivElement | null>, first: RefObject<HTMLElement | null>, opener: HTMLElement | null) {
  useEffect(() => {
    const behind = [...document.body.children].filter((element) => element !== scrim.current && element.tagName !== "SCRIPT" && !element.hasAttribute("inert"));
    for (const element of behind) element.setAttribute("inert", "");
    document.body.classList.add("has-sheet");
    first.current?.focus();
    return () => {
      for (const element of behind) element.removeAttribute("inert");
      document.body.classList.remove("has-sheet");
      opener?.focus();
    };
  }, [scrim, first, opener]);
}

const mark = (seat: 1 | 2, small = true) => <i className={`mark${small ? " sm" : ""} p${seat}`} aria-hidden="true" />;

function ScoreField({ id, seat, label, value, bad, onChange, inputRef }: { id: string; seat: 1 | 2; label: string; value: string; bad: boolean; onChange: (value: string) => void; inputRef: RefObject<HTMLInputElement | null> }) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {mark(seat)}
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        name={id}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        value={value}
        aria-invalid={bad ? true : undefined}
        aria-describedby={bad ? `${id}-e` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {bad ? (
        <p className="err" id={`${id}-e`} role="alert">
          <NoticeIcon />
          <span>Use a whole number from 0 to 999.</span>
        </p>
      ) : null}
    </div>
  );
}

function ScoreSheet({ rivalryId, rivalName, viewerSeat, shown, you, rival, otherType, otherScore, opener, onClose }: Common & { shown: GameType; you: number; rival: number; otherType: GameType; otherScore: { you: number; rival: number }; opener: HTMLElement | null; onClose: () => void }) {
  const ids = useId();
  const { showRivalryChange, refresh } = useUndo();
  const [, setOverride] = useOverrideStore();
  const [youText, setYouText] = useState(String(you));
  const [rivalText, setRivalText] = useState(String(rival));
  const [bad, setBad] = useState({ you: false, rival: false });
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<FailureReason | null>(null);
  const scrim = useRef<HTMLDivElement | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const youInput = useRef<HTMLInputElement | null>(null);
  const rivalInput = useRef<HTMLInputElement | null>(null);
  // One key for one set of numbers: an attempt that is tried again carries the same key, so it is applied once.
  const attempt = useRef<{ values: string; key: string } | null>(null);
  const rivalSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  useSheet(scrim, heading, opener);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const y = parseScoreNumber(youText);
    const r = parseScoreNumber(rivalText);
    setBad({ you: y === null, rival: r === null });
    if (y === null || r === null) {
      (y === null ? youInput : rivalInput).current?.focus();
      return;
    }
    if (y === you && r === rival) {
      onClose();
      return;
    }
    const values = `${y}-${r}`;
    if (attempt.current?.values !== values) attempt.current = { values, key: crypto.randomUUID() };
    setSaving(true);
    setFailure(null);
    // The score shows the new numbers at once, behind the sheet; if the save fails they go back.
    setOverride({ gameType: shown, you: y, rival: r, settled: false });
    const result = await typedScoreRequest(rivalryId, { gameType: shown, you: y, rival: r, saveKey: attempt.current.key });
    setSaving(false);
    if (!result.ok) {
      setOverride(null);
      setFailure(result.reason);
      return;
    }
    // The "Score set to … by you" line takes the new numbers with the score, as the other player's page does from the change check.
    const line = changedLine({ id: result.eventId, kind: "set_score", you: y, rival: r, by: "you", byYou: true, at: new Date().toISOString() }, utcDay());
    setOverride({ gameType: shown, you: y, rival: r, settled: true, lines: { [shown]: line } });
    onClose();
    showRivalryChange(rivalryId, result.eventId, `Score set to ${y}–${r}`);
    refresh();
  }

  const failureText = failure ? notDone("score", failure, `The score is still ${you}–${rival}.`) : null;

  return createPortal(
    <div className="scrim" ref={scrim} onKeyDown={(event) => (event.key === "Escape" ? onClose() : undefined)}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={`${ids}-title`}>
        <form onSubmit={submit} noValidate>
          <div className="top">
            <h2 id={`${ids}-title`} ref={heading} tabIndex={-1}>
              {`Edit the ${shown} score`}
            </h2>
            <button type="button" className="quiet" onClick={onClose}>
              Cancel
            </button>
          </div>
          <div className="body" tabIndex={0} role="group" aria-label="Score">
            <div className="scores">
              <ScoreField id={`${ids}-you`} seat={viewerSeat} label="You" value={youText} bad={bad.you} inputRef={youInput} onChange={(value) => { setYouText(value); setBad((current) => ({ ...current, you: false })); }} />
              <ScoreField id={`${ids}-rival`} seat={rivalSeat} label={rivalName} value={rivalText} bad={bad.rival} inputRef={rivalInput} onChange={(value) => { setRivalText(value); setBad((current) => ({ ...current, rival: false })); }} />
            </div>
            <p className="meta">{`The score becomes this now. Games logged after it count on from here. The ${otherType} score stays ${otherScore.you}–${otherScore.rival}.`}</p>
          </div>
          <div className="foot">
            {failureText ? (
              <div className="notice" role="alert">
                <NoticeIcon />
                <div>
                  <b>{failureText.bold}</b>
                  {failureText.rest}
                </div>
              </div>
            ) : null}
            <button type="submit" className="btn" aria-disabled={saving ? true : undefined}>
              {failure ? "Try again" : saving ? "Saving…" : "Save score"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/** "Edit score": a quiet, underlined action under the score line that opens the score dialog for the type on screen. */
export function EditScore({ rivalryId, rivalName, viewerSeat, ...scores }: Common & Scores) {
  // The button that opened the dialog, kept so focus can go back to it.
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  const { shown, live } = useLiveShown(scores);
  const otherType: GameType = shown === "8-ball" ? "9-ball" : "8-ball";
  const otherScore = shown === scores.type ? scores.otherOverall : scores.breakdown.overall;
  return (
    <>
      <button type="button" className="quiet block edit-score link" onClick={(event) => setOpener(event.currentTarget)}>
        Edit score
      </button>
      {opener ? (
        <ScoreSheet
          rivalryId={rivalryId}
          rivalName={rivalName}
          viewerSeat={viewerSeat}
          shown={shown}
          you={live.overall.you}
          rival={live.overall.rival}
          otherType={otherType}
          otherScore={otherScore}
          opener={opener}
          onClose={() => setOpener(null)}
        />
      ) : null}
    </>
  );
}

type Kind = "reset" | "delete";

function ConfirmSheet({ kind, rivalryId, rivalName, eight, nine, opener, onClose }: { kind: Kind; rivalryId: string; rivalName: string; eight: Summary; nine: Summary; opener: HTMLElement | null; onClose: () => void }) {
  const ids = useId();
  const router = useRouter();
  const { showRivalryChange, refresh } = useUndo();
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<FailureReason | null>(null);
  const scrim = useRef<HTMLDivElement | null>(null);
  const cancel = useRef<HTMLButtonElement | null>(null);
  const key = useRef(crypto.randomUUID());
  useSheet(scrim, cancel, opener);

  const isReset = kind === "reset";
  const items: string[] = [];
  for (const [type, score] of [["8-ball", eight], ["9-ball", nine]] as const) {
    const item = confirmationItem(kind, type, score);
    if (item) items.push(item);
  }
  if (isReset && (eight.typed || nine.typed)) items.push("Any typed score");
  if (!isReset) items.push(`${rivalName}’s access to it, and any unused invite link`);

  async function confirm() {
    if (saving) return;
    setSaving(true);
    setFailure(null);
    const result = isReset ? await resetRequest(rivalryId, key.current) : await deleteRivalryRequest(rivalryId, key.current);
    setSaving(false);
    if (!result.ok) {
      setFailure(result.reason);
      return;
    }
    if (isReset) {
      onClose();
      showRivalryChange(rivalryId, result.eventId, "Reset to 0–0");
      refresh();
      return;
    }
    // Leaving the page: the sheet goes with it, and the bar (which lives above the pages) is still there on "Your rivalries".
    onClose();
    showRivalryChange(rivalryId, result.eventId, `You v ${rivalName} deleted`);
    router.push("/rivalries");
  }

  const failureText = failure ? notDone(kind, failure, isReset ? "Nothing was reset." : "Nothing was deleted.") : null;

  return createPortal(
    <div className="scrim" ref={scrim} onKeyDown={(event) => (event.key === "Escape" ? onClose() : undefined)}>
      <div className="sheet confirm" role="alertdialog" aria-modal="true" aria-labelledby={`${ids}-title`} aria-describedby={`${ids}-body`}>
        <div className="top">
          <h2 id={`${ids}-title`}>{isReset ? "Reset to 0–0?" : "Delete this rivalry?"}</h2>
        </div>
        <div className="body" id={`${ids}-body`}>
          <p className="lede">{isReset ? `Both scores go back to 0–0 for you and ${rivalName}. This removes:` : `You v ${rivalName} goes for both of you. This removes:`}</p>
          <ul className="what">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="meta">{isReset ? "You both stay in the rivalry and your pubs stay on the list. You can undo for 8 seconds." : "You can undo for 8 seconds. After that it can’t be brought back."}</p>
        </div>
        <div className="foot">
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
            <button type="button" ref={cancel} className="btn second" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn" aria-disabled={saving ? true : undefined} onClick={confirm}>
              {failure ? "Try again" : saving ? (isReset ? "Resetting…" : "Deleting…") : isReset ? "Reset to 0–0" : "Delete rivalry"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface Summary {
  you: number;
  rival: number;
  games: number;
  /** A typed score is part of it. */
  typed: boolean;
}

function Chevron() {
  return (
    <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.5 4l6 6-6 6" />
    </svg>
  );
}

/** "This rivalry": the last section of the left column, two quiet rows in the Your-rivalries row style. */
export function ManageRivalry({ rivalryId, rivalName, eight, nine }: { rivalryId: string; rivalName: string; eight: Summary; nine: Summary }) {
  const [open, setOpen] = useState<{ kind: Kind; opener: HTMLElement } | null>(null);
  const headingId = useId();
  return (
    <section className="sec manage" aria-labelledby={headingId}>
      <h2 id={headingId}>This rivalry</h2>
      <ul className="list">
        <li>
          <button type="button" onClick={(event) => setOpen({ kind: "reset", opener: event.currentTarget })}>
            <div>
              <b>Reset to 0–0</b>
              <small>{`Clears every game for you and ${rivalName}`}</small>
            </div>
            <Chevron />
          </button>
        </li>
        <li>
          <button type="button" onClick={(event) => setOpen({ kind: "delete", opener: event.currentTarget })}>
            <div>
              <b>Delete rivalry</b>
              <small>{`Removes it for you and ${rivalName}`}</small>
            </div>
            <Chevron />
          </button>
        </li>
      </ul>
      {open ? <ConfirmSheet kind={open.kind} rivalryId={rivalryId} rivalName={rivalName} eight={eight} nine={nine} opener={open.opener} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { undoRivalryChangeRequest } from "@/lib/rivalry-requests";
import { editGameRequest, undoDeleteRequest, type GamePayload } from "@/lib/save-game";
import type { RemovedGame } from "@/lib/scores";

/** How long the bar stays (the design rules' --toast-duration, 8000ms; N2). */
export const UNDO_MS = 8000;

type Bar =
  | { kind: "deleted"; rivalryId: string; gameId: string }
  | { kind: "edited"; rivalryId: string; gameId: string; before: GamePayload }
  // PST-1c: a typed score, a reset or a deleted rivalry; `text` is the bar's words ("Score set to 30–24").
  | { kind: "rivalry"; rivalryId: string; eventId: string; text: string };

const TEXT = { deleted: "Game deleted", edited: "Changes saved" } as const;

interface UndoApi {
  /** A game was deleted: it leaves the list and the numbers at once, and the bar offers to bring it back. */
  showDeleted: (game: RemovedGame & { rivalryId: string }) => void;
  /** A game was edited: the bar offers to put its old details back. */
  showEdited: (rivalryId: string, gameId: string, before: GamePayload) => void;
  /** A typed score, reset or delete was made: the bar offers Undo of that change (for the player who made it). */
  showRivalryChange: (rivalryId: string, eventId: string, text: string) => void;
  /** Asks the page for the server's newest numbers (after a one-tap log or a detail was saved). */
  refresh: () => void;
}

const UndoContext = createContext<(UndoApi & { removed: RemovedGame[] }) | null>(null);

/** Lets a sheet raise the saved / deleted bar, which outlives the sheet. */
export function useUndo(): UndoApi {
  const context = useContext(UndoContext);
  if (!context) throw new Error("useUndo needs an UndoProvider");
  return context;
}

/** The games deleted but not yet gone from the page's own data. Empty where there is no provider (the score page). */
export function useRemoved(): RemovedGame[] {
  return useContext(UndoContext)?.removed ?? [];
}

/** The chalk bar at the bottom (N2): announced politely, 8 seconds, paused while hovered or focused by the user. */
export function UndoProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [bar, setBar] = useState<(Bar & { n: number }) | null>(null);
  const [removed, setRemoved] = useState<RemovedGame[]>([]);
  const [refreshing, startRefresh] = useTransition();
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const undo = useRef<HTMLButtonElement | null>(null);
  const counter = useRef(0);
  const ownFocus = useRef(false);

  const refresh = useCallback(() => startRefresh(() => router.refresh()), [router]);

  const show = useCallback((next: Bar) => {
    counter.current += 1;
    setFailed(false);
    setPaused(false);
    setBar({ ...next, n: counter.current });
  }, []);

  const api: UndoApi = {
    refresh,
    showDeleted: ({ rivalryId, ...game }) => {
      setRemoved((current) => [...(refreshing ? current.filter((entry) => entry.gameId !== game.gameId) : []), game]);
      show({ kind: "deleted", rivalryId, gameId: game.gameId });
      refresh();
    },
    showRivalryChange: (rivalryId, eventId, text) => {
      show({ kind: "rivalry", rivalryId, eventId, text });
    },
    showEdited: (rivalryId, gameId, before) => {
      show({ kind: "edited", rivalryId, gameId, before });
      refresh();
    },
  };

  function hide() {
    // If the keyboard was on the bar, put it back on the page's first button rather than dropping it on the page.
    if (undo.current && document.activeElement === undo.current) document.querySelector<HTMLElement>("main .winner")?.focus();
    setBar(null);
  }

  // The timer restarts for each new bar and only runs while the bar is neither hovered nor focused by the user.
  useEffect(() => {
    if (!bar || paused) return;
    const timer = setTimeout(() => setBar(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [bar, paused]);

  // A save or delete from the keyboard leaves nothing on screen to return to, so the bar's button takes focus.
  // That focus is ours, not the user's: it must not pause the 8 seconds.
  useEffect(() => {
    if (!bar) return;
    ownFocus.current = true;
    undo.current?.focus();
    ownFocus.current = false;
  }, [bar?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  async function onUndo() {
    if (!bar || busy) return;
    setBusy(true);
    const result =
      bar.kind === "rivalry"
        ? await undoRivalryChangeRequest(bar.rivalryId, bar.eventId).then((answer) => (answer.ok ? { ok: true as const } : { ok: false as const }))
        : bar.kind === "deleted"
          ? await undoDeleteRequest(bar.rivalryId, bar.gameId)
          : await editGameRequest(bar.rivalryId, bar.gameId, bar.before);
    setBusy(false);
    if (!result.ok) {
      setFailed(true);
      return;
    }
    if (bar.kind === "deleted") setRemoved((current) => current.filter((entry) => entry.gameId !== bar.gameId));
    hide();
    refresh();
  }

  return (
    <UndoContext.Provider value={{ ...api, removed: refreshing ? removed : [] }}>
      {children}
      <div className="toast-slot" role="status" aria-live="polite">
        {bar ? (
          <div
            className="toast"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => {
              if (!ownFocus.current) setPaused(true);
            }}
            onBlur={() => setPaused(false)}
          >
            <span>{failed ? "Couldn’t undo. Check your connection and try again." : bar.kind === "rivalry" ? bar.text : TEXT[bar.kind]}</span>
            <button type="button" ref={undo} aria-disabled={busy ? true : undefined} onClick={onUndo}>
              {failed ? "Try again" : "Undo"}
            </button>
          </div>
        ) : null}
      </div>
    </UndoContext.Provider>
  );
}

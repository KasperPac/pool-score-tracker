"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { undoDeleteRequest } from "@/lib/save-game";

/** How long the bar stays (the design rules' --toast-duration, 8000ms; N2). */
export const UNDO_MS = 8000;

interface Deleted {
  rivalryId: string;
  gameId: string;
}

const UndoContext = createContext<{ showDeleted: (deleted: Deleted) => void } | null>(null);

/** Lets a sheet raise the "Game deleted / Undo" bar, which outlives the sheet. */
export function useUndo() {
  const context = useContext(UndoContext);
  if (!context) throw new Error("useUndo needs an UndoProvider");
  return context;
}

/** The chalk bar at the bottom (N2): announced politely, 8 seconds, paused while hovered or focused. */
export function UndoProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [deleted, setDeleted] = useState<(Deleted & { n: number }) | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const undo = useRef<HTMLButtonElement | null>(null);
  const counter = useRef(0);

  const showDeleted = useCallback((next: Deleted) => {
    counter.current += 1;
    setFailed(false);
    setPaused(false);
    setDeleted({ ...next, n: counter.current });
  }, []);

  function hide() {
    // If the keyboard was on the bar, put it back on the page's first button rather than dropping it on the page.
    if (undo.current && document.activeElement === undo.current) document.querySelector<HTMLElement>("main .winner")?.focus();
    setDeleted(null);
  }

  // The timer restarts for each new delete and only runs while the bar is neither hovered nor focused.
  useEffect(() => {
    if (!deleted || paused) return;
    const timer = setTimeout(() => setDeleted(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [deleted, paused]);

  // A delete that came from the keyboard leaves nothing on screen to return to, so the bar's button takes focus.
  useEffect(() => {
    if (deleted) undo.current?.focus();
  }, [deleted?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  async function onUndo() {
    if (!deleted || busy) return;
    setBusy(true);
    const result = await undoDeleteRequest(deleted.rivalryId, deleted.gameId);
    setBusy(false);
    if (!result.ok) {
      setFailed(true);
      return;
    }
    hide();
    router.refresh();
  }

  return (
    <UndoContext.Provider value={{ showDeleted }}>
      {children}
      <div className="toast-slot" role="status" aria-live="polite">
        {deleted ? (
          <div
            className="toast"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <span>{failed ? "Couldn’t undo. Check your connection and try again." : "Game deleted"}</span>
            <button type="button" ref={undo} aria-disabled={busy ? true : undefined} onClick={onUndo}>
              {failed ? "Try again" : "Undo"}
            </button>
          </div>
        ) : null}
      </div>
    </UndoContext.Provider>
  );
}

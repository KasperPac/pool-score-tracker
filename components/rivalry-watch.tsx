"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { activitySignature, changedLine, type RivalryActivity } from "@/lib/rivalry-changes";
import { utcDay } from "@/lib/dates";
import { TopBar } from "./top-bar";
import { useOverrideStore } from "./added-games";
import { useUndo } from "./undo-bar";

/** How often the open rivalry page asks what changed (the design's "within 5 seconds"). One small request, only while the page is showing. */
export const WATCH_MS = 1000;

/**
 * Keeps the open rivalry page current with what the other player does to the rivalry as a whole (PST-1c): a typed score
 * or a reset reloads the page's data; a delete replaces the page with the "deleted" panel (design state `gone`). A save
 * that comes back "not found" (a tap in a rivalry just deleted) asks at once instead of waiting.
 */
export function RivalryWatch({ rivalryId, signature, children }: { rivalryId: string; signature: string; children: ReactNode }) {
  const { refresh } = useUndo();
  const [gone, setGone] = useState<string | null>(null);
  const [, setOverride] = useOverrideStore();
  const asked = useRef(signature);

  useEffect(() => {
    asked.current = signature;
  }, [signature]);

  useEffect(() => {
    let stopped = false;
    let running = false;
    async function check() {
      if (running || stopped) return;
      running = true;
      try {
        const response = await fetch(`/api/rivalries/${rivalryId}/activity`, { cache: "no-store" });
        if (!response.ok) return;
        const activity = (await response.json()) as RivalryActivity;
        if (stopped) return;
        if (activity.deleted && !activity.deleted.byYou) {
          setGone(activity.deleted.by);
          return;
        }
        const now = activitySignature(activity);
        if (now !== asked.current) {
          const before = asked.current.split("|")[0];
          asked.current = now;
          // A new typed score or reset shows at once, from this answer (as a delete does); the page's own data reloads after it.
          const today = utcDay();
          const lines = {
            "8-ball": activity.changes["8-ball"] ? changedLine(activity.changes["8-ball"], today) : null,
            "9-ball": activity.changes["9-ball"] ? changedLine(activity.changes["9-ball"], today) : null,
          };
          const latest = activity.latest;
          if (latest && !latest.byYou && latest.id !== before) {
            if (latest.kind === "reset" && activity.changes["8-ball"]?.id === latest.id && activity.changes["9-ball"]?.id === latest.id) {
              setOverride({ gameType: "8-ball", you: 0, rival: 0, settled: true, reset: true, lines });
            } else if (latest.kind === "set_score" && activity.changes[latest.gameType]?.id === latest.id) {
              setOverride({ gameType: latest.gameType, you: latest.you, rival: latest.rival, settled: true, lines });
            }
          }
          refresh();
        }
      } catch {
        // Offline for a moment: the next check tries again.
      } finally {
        running = false;
      }
    }
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void check();
    }, WATCH_MS);
    const now = () => void check();
    window.addEventListener("pst-rivalry-check", now);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("pst-rivalry-check", now);
    };
  }, [rivalryId, refresh, setOverride]);

  if (gone === null) return <>{children}</>;
  return (
    <>
      <TopBar action={{ href: "/account", label: "Account" }} />
      <main className="wrap">
        <div className="panel" role="alert">
          <h1>{`${gone} deleted this rivalry`}</h1>
          <p>Its score and games are gone for both of you.</p>
          <Link className="btn" href="/rivalries">
            Your rivalries
          </Link>
        </div>
      </main>
    </>
  );
}

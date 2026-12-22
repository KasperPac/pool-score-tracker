"use client";

import { createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { GameType } from "@/lib/game-options";
import type { AddedGame } from "@/lib/scores";

/** A game counted on the page at the tap, before the server has answered. `key` is its save key. */
export interface PendingGame extends AddedGame {
  key: string;
  /** The server's id once the save has returned. */
  gameId: string | null;
  playedOn: string;
}

type Store = [PendingGame[], Dispatch<SetStateAction<PendingGame[]>>];

const AddedContext = createContext<Store | null>(null);

/** The type the player has just chosen in the details, shown before the page's address has moved to it. */
type ShownTypeStore = [GameType | null, Dispatch<SetStateAction<GameType | null>>];
const ShownTypeContext = createContext<ShownTypeStore | null>(null);

/** A typed score shown on the page at Save, before the server has answered. `settled` once the server has said yes: it goes when the page's own data arrives. */
export interface TypedOverride {
  gameType: GameType;
  you: number;
  rival: number;
  settled: boolean;
  /** The other player reset the rivalry (PST-1c): both types show 0–0 until the page's data arrives. */
  reset?: boolean;
  /** The "Score set to … by …" / "Reset to 0–0 by …" line of each type, from the change check's answer (PST-1c); the page's own line replaces it when its data arrives. */
  lines?: Partial<Record<GameType, string | null>>;
}
type OverrideStore = [TypedOverride | null, Dispatch<SetStateAction<TypedOverride | null>>];
const OverrideContext = createContext<OverrideStore | null>(null);

/** Holds the games tapped on this page that the server's own numbers may not include yet. */
export function AddedProvider({ children }: { children: ReactNode }) {
  const store = useState<PendingGame[]>([]);
  const shown = useState<GameType | null>(null);
  const override = useState<TypedOverride | null>(null);
  return (
    <AddedContext.Provider value={store}>
      <ShownTypeContext.Provider value={shown}>
        <OverrideContext.Provider value={override}>{children}</OverrideContext.Provider>
      </ShownTypeContext.Provider>
    </AddedContext.Provider>
  );
}

export function useShownTypeStore(): ShownTypeStore {
  const store = useContext(ShownTypeContext);
  if (!store) throw new Error("useShownTypeStore needs an AddedProvider");
  return store;
}

/** The type to show: the one just chosen in the details until the page's own type (from its address) has caught up. */
export function useShownType(pageType: GameType): GameType {
  const shown = useContext(ShownTypeContext)?.[0] ?? null;
  return shown ?? pageType;
}

/** Forgets the chosen type once the page's type changes: the address has moved (or the player followed the switch). */
export function ShownTypeSync({ pageType }: { pageType: GameType }) {
  const [, setShown] = useShownTypeStore();
  useEffect(() => setShown(null), [pageType, setShown]);
  return null;
}

export function useOverrideStore(): OverrideStore {
  const store = useContext(OverrideContext);
  if (!store) throw new Error("useOverrideStore needs an AddedProvider");
  return store;
}

/** The typed score on screen before the server's own numbers have it, or null. */
export function useTypedOverride(): TypedOverride | null {
  return useContext(OverrideContext)?.[0] ?? null;
}

/** The line under the score about the latest typed score or reset: the page's own, or the one from the other player's change just seen. */
export function ChangedLine({ type, line }: { type: GameType; line: string | null }) {
  const override = useTypedOverride();
  const own = override?.lines?.[type];
  const shown = own === undefined ? line : own;
  // Always on the page, so a screen reader announces the line when it appears (the Undo bar's pattern).
  return <div role="status" aria-live="polite">{shown ? <p className="changed">{shown}</p> : null}</div>;
}

/** Hides its children once the other player's reset has been seen, until the page's own data arrives: the games and the link to the full score are gone with the score. */
export function HideWhenReset({ children }: { children: ReactNode }) {
  return useTypedOverride()?.reset ? null : <>{children}</>;
}

/** Drops a saved typed score once the page's server data has arrived (it comes with the new numbers). Runs when `data` is a new render. */
export function OverrideSync({ data }: { data: unknown }) {
  const [, setOverride] = useOverrideStore();
  useEffect(() => setOverride((current) => (current?.settled ? null : current)), [data, setOverride]);
  return null;
}

export function useAddedStore(): Store {
  const store = useContext(AddedContext);
  if (!store) throw new Error("useAddedStore needs an AddedProvider");
  return store;
}

/**
 * The tapped games the page's server data doesn't have yet. `knownIds` comes from the same server render as the
 * numbers it goes with, so a game is counted once: from the overlay until the server's data holds it, never both.
 */
export function useAdded(knownIds: string[]): PendingGame[] {
  const context = useContext(AddedContext);
  return (context?.[0] ?? []).filter((game) => !(game.gameId && knownIds.includes(game.gameId)));
}

/** Drops the overlay's copy of a game once the server's data holds it (the numbers already count it from the server). */
export function AddedSync({ knownIds }: { knownIds: string[] }) {
  const [, setAdded] = useAddedStore();
  const joined = knownIds.join(",");
  useEffect(() => {
    const known = joined ? joined.split(",") : [];
    setAdded((current) => (current.some((game) => game.gameId && known.includes(game.gameId)) ? current.filter((game) => !(game.gameId && known.includes(game.gameId))) : current));
  }, [joined, setAdded]);
  return null;
}

export type { GameType };

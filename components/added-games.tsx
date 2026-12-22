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

/** Holds the games tapped on this page that the server's own numbers may not include yet. */
export function AddedProvider({ children }: { children: ReactNode }) {
  const store = useState<PendingGame[]>([]);
  return <AddedContext.Provider value={store}>{children}</AddedContext.Provider>;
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

"use client";

import { type Card, latestCities } from "@/lib/api";
import { createContext, type ReactNode, use, useEffect, useState } from "react";

/**
 * The newest published towns: null while loading, empty when there are none or the server is unreachable.
 * `recent` when every one of them was published in the last week
 */
type Latest = { cities: Card[]; recent: boolean } | null;
const Towns = createContext<Latest>(null);
const week = 7 * 86_400_000;

/** Fetches the newest towns once for the whole landing page (the hero's "newest town" card and the towns strip) */
export function LatestTowns({ children }: { children: ReactNode }) {
  const [latest, setLatest] = useState<Latest>(null);
  useEffect(() => {
    latestCities(8)
      .then((cities) => setLatest({ cities, recent: cities.length > 0 && cities.every(({ publishedAt }) => Date.now() - publishedAt < week) }))
      .catch(() => setLatest({ cities: [], recent: false }));
  }, []);
  return <Towns value={latest}>{children}</Towns>;
}

export const useLatestTowns = () => use(Towns);

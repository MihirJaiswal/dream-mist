import type { Card } from "@/lib/api";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** City ids made by short_id() */
export function isGameId(id: string) {
  return /^[a-z0-9]{10}$/.test(id);
}

/** Server-side client with the public key (no session: only what anyone may see) */
function anonymous() {
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** PostgREST's answer when a function doesn't exist (its database migration isn't applied yet) */
const missingFunction = "PGRST202";

/** Games shared on Explore for the sitemap: ids and last edits only, newest first (empty when the server can't be reached) */
export async function publishedGames(): Promise<{ id: string; updated: number }[]> {
  if (!url || !key) {
    return [];
  }
  try {
    const db = anonymous();
    const { data, error } = await db.rpc("sitemap_cities");
    if (!error) {
      return ((data as { id: string; updated_at: string }[] | null) ?? []).map(({ id, updated_at }) => ({ id, updated: Date.parse(updated_at) }));
    }
    if (error.code !== missingFunction) {
      return [];
    }
    //Before the site hardening migration: Explore's cards (the newest 500)
    const cards = await db.rpc("explore");
    return ((cards.data as Card[] | null) ?? []).map(({ id, updated }) => ({ id, updated }));
  } catch {
    return [];
  }
}

/** The newest games on Explore, read when the page is built so crawlers find links to them in its HTML (empty when the server can't be reached) */
export async function newestGames(count = 24): Promise<Card[]> {
  if (!url || !key) {
    return [];
  }
  try {
    const db = anonymous();
    const { data, error } = await db.rpc("latest_cities", { n: count });
    if (!error) {
      return (data as Card[] | null) ?? [];
    }
    if (error.code !== missingFunction) {
      return [];
    }
    //Before the site hardening migration: Explore's cards, newest first
    const cards = await db.rpc("explore");
    return ((cards.data as Card[] | null) ?? []).slice(0, count);
  } catch {
    return [];
  }
}

/**
 * A game's card for its page and link preview, looked up on the server (null when it doesn't exist).
 * Throws when the server can't be reached or answers with an error, so a cached page never says a game is missing when it isn't.
 * Cached per request, so the page and its metadata share one lookup
 */
export const gameCard = cache(async (id: string): Promise<Card | null> => {
  if (!url || !key || !isGameId(id)) {
    return null;
  }
  const db = anonymous();
  const { data, error } = await db.rpc("city_card_of", { city_id: id });
  if (!error) {
    return (data as Card | null) ?? null;
  }
  //Only before the game pages migration (city_card_of missing) fall back to the full city, which carries its card too:
  //it can be megabytes, too heavy to read on any other error
  if (error.code !== missingFunction) {
    throw new Error(`Couldn't look up game ${id}: ${error.message}`);
  }
  const full = await db.rpc("get_city", { city_id: id });
  if (full.error) {
    throw new Error(`Couldn't look up game ${id}: ${full.error.message}`);
  }
  return ((full.data as { meta?: Card } | null)?.meta as Card | undefined) ?? null;
});

/**
 * Website data on Supabase: the signed-in user, published cities and likes.
 */
import { configured, supabase } from "@/lib/supabase";

/** Editor url */
export function edit(hash = "") {
  return `/editor${hash ? `#${hash}` : ""}`;
}

/** Published city card */
export type Card = {
  id: string;
  name: string;
  owner: string;
  author: string;
  description: string;
  thumb: string;
  width: number;
  height: number;
  interiors: number;
  story: number;
  published?: boolean;
  publishedAt: number;
  updated: number;
  forkOf?: null | { id: string; name: string; owner: string };
  plays: number;
  forks: number;
  likes: number;
  mine?: boolean;
  liked?: boolean;
};

/** Where a login comes back to: the page it started on (Supabase's redirect URLs allow every page of the site) */
function back() {
  return `${location.origin}${location.pathname}${location.search}`;
}

/** Continue with Google: leaves the page, Google and Supabase bring the player back to it signed in */
export async function loginWithGoogle() {
  const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: back() } });
  if (error) {
    throw error;
  }
}

/** Email a sign-in link (new addresses get an account): the link brings the player back to this page signed in */
export async function loginWithEmail(email: string) {
  const { error } = await supabase().auth.signInWithOtp({ email, options: { emailRedirectTo: back() } });
  if (error) {
    throw error;
  }
}

/** Log out of the account on this device */
export async function logout() {
  await supabase().auth.signOut();
  account = null;
}

/** Signed-in user */
type Me = { id: string; username: string };

/** The current user's lookup, shared by every component on the page until the session changes */
let account = null as null | Promise<Me | null | undefined>;
let following = false;

/** Current user (null when logged out, undefined when online features aren't set up or unreachable) */
export function me() {
  if (!configured) {
    return Promise.resolve(undefined);
  }
  if (!following) {
    following = true;
    //Signing in or out (here or in another tab) looks the user up again
    supabase().auth.onAuthStateChange((event, session) => {
      const pending = account;
      if (!pending) {
        return;
      }
      if (event === "SIGNED_OUT" || event === "USER_UPDATED") {
        account = null;
        return;
      }
      void pending.then((known) => {
        if (account === pending && (known?.id ?? null) !== (session?.user.id ?? null)) {
          account = null;
        }
      });
    });
  }
  if (!account) {
    const pending: Promise<Me | null | undefined> = lookup().then((found) => {
      //Unreachable: try again next time
      if (found === undefined && account === pending) {
        account = null;
      }
      return found;
    });
    account = pending;
  }
  return account.then((found) => (found ? { username: found.username } : found));
}

/** Read the signed-in account's profile (internal) */
async function lookup(): Promise<Me | null | undefined> {
  try {
    const { data } = await supabase().auth.getSession();
    const id = data.session?.user.id;
    if (!id) {
      return null;
    }
    const { data: profile, error } = await supabase().from("profiles").select("username").eq("id", id).maybeSingle();
    if (error) {
      return undefined;
    }
    return profile ? { id, username: profile.username as string } : null;
  } catch {
    return undefined;
  }
}

/** Did the signed-in user like a city (false when signed out) */
export async function likedCity(id: string) {
  const { data } = await supabase().auth.getSession();
  const user = data.session?.user.id;
  if (!user) {
    return false;
  }
  const { data: row, error } = await supabase().from("likes").select("city_id").eq("city_id", id).eq("user_id", user).maybeSingle();
  if (error) {
    throw new Error(error.message);
  }
  return Boolean(row);
}

/** Published cities */
export async function explore() {
  if (!configured) {
    throw new Error("Explore isn't set up yet: add the Supabase URL and key to the environment.");
  }
  const { data, error } = await supabase().rpc("explore");
  if (error) {
    throw new Error(error.message);
  }
  return data as Card[];
}

/** PostgREST's answer when a function doesn't exist (the database migration that adds it isn't applied yet) */
export const missingFunction = "PGRST202";

/** The newest published cities (at most 24) */
export async function latestCities(count = 3) {
  if (!configured) {
    throw new Error("Explore isn't set up yet: add the Supabase URL and key to the environment.");
  }
  const { data, error } = await supabase().rpc("latest_cities", { n: count });
  if (error?.code === missingFunction) {
    return (await explore()).sort((a, b) => b.publishedAt - a.publishedAt).slice(0, count);
  }
  if (error) {
    throw new Error(error.message);
  }
  return data as Card[];
}

/** Cards of some published cities (at most 100 ids, unpublished and missing ones are left out) */
export async function cityCards(ids: string[]) {
  if (!ids.length) {
    return [];
  }
  const { data, error } = await supabase().rpc("city_cards", { ids: ids.slice(0, 100) });
  if (error?.code === missingFunction) {
    const wanted = new Set(ids);
    return (await explore()).filter(({ id }) => wanted.has(id));
  }
  if (error) {
    throw new Error(error.message);
  }
  return data as Card[];
}

/** Like or unlike a city */
export async function like(id: string) {
  const { data, error } = await supabase().rpc("toggle_like", { city_id: id });
  if (error) {
    throw new Error(error.message);
  }
  return data as { liked: boolean; likes: number };
}

/** Cities of the signed-in account (owned or joined as a builder), last edited first */
export async function myCities() {
  const { data, error } = await supabase().rpc("my_cities");
  if (error) {
    throw new Error(error.message);
  }
  return data as Card[];
}

/** Progress in a game someone else made: badges won there and story steps done */
export type Playing = { city: Card; badges: number; steps: number };

/** Published games the signed-in trainer started, most recent first (their account save, or this browser's) */
export async function playing(): Promise<Playing[]> {
  type Save = { started?: string[]; badges?: { world?: string }[]; story?: Record<string, string[]> };
  const { data } = await supabase().from("trainers").select("data").maybeSingle();
  let save = (data?.data ?? null) as Save | null;
  if (!save) {
    try {
      save = JSON.parse(localStorage.getItem("dreammist.trainer") ?? "null");
    } catch {
      save = null;
    }
  }
  const started = [...new Set([...(save?.started ?? [])].reverse())];
  const byId = new Map((await cityCards(started)).map((card) => [card.id, card]));
  return started.flatMap((id) => {
    const city = byId.get(id);
    return city ? [{ city, badges: save!.badges?.filter(({ world }) => world === id).length ?? 0, steps: save!.story?.[id]?.length ?? 0 }] : [];
  });
}

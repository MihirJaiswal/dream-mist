"use client";

import { CityCard } from "@/components/site/city-card";
import { PixelButton } from "@/components/site/landing/pixel";
import { type Card, edit, me, myCities, type Playing, playing } from "@/lib/api";
import { configured, sessionCookie, supabase } from "@/lib/supabase";
import { Compass, Plus } from "@phosphor-icons/react";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";

/** Is there a session cookie (it may have expired: SignedInHome checks it) */
function hasSession() {
  return document.cookie.split(/;\s*/).some((cookie) => sessionCookie.test(cookie.slice(0, cookie.indexOf("="))));
}

/** Look at the cookie again whenever the visitor signs in or out */
function followSession(changed: () => void) {
  if (!configured) {
    return () => {};
  }
  const { data } = supabase().auth.onAuthStateChange(() => setTimeout(changed, 0));
  return () => data.subscription.unsubscribe();
}

/**
 * Home, decided in the browser so the page itself stays static: the landing page (`children`) for visitors, your games and cities once
 * signed in. The (site) layout's inline script hides the landing page before it paints when there's a session cookie
 */
export function HomeSwitch({ children }: { children: ReactNode }) {
  const signedIn = useSyncExternalStore(followSession, hasSession, () => false);
  useEffect(() => {
    //Once the right home shows, stop hiding the landing page (it's also the fallback for an expired session)
    if (signedIn === hasSession()) {
      delete document.documentElement.dataset.home;
    }
  }, [signedIn]);
  return signedIn ? <SignedInHome fallback={children} /> : children;
}

/** Signed-in home, like a dashboard: the games you're playing and your cities (`fallback` when the session turns out to be gone) */
export function SignedInHome({ fallback }: { fallback: ReactNode }) {
  const [user, setUser] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const [cities, setCities] = useState<Card[] | null>(null);
  const [games, setGames] = useState<Playing[] | null>(null);
  useEffect(() => {
    me().then(async (account) => {
      if (!account) {
        return setGone(true);
      }
      setUser(account.username);
      const [mine, started] = await Promise.all([myCities().catch(() => [] as Card[]), playing().catch(() => [] as Playing[])]);
      setCities(mine);
      //Your own cities are already below
      const own = new Set(mine.map(({ id }) => id));
      setGames(started.filter(({ city }) => !own.has(city.id)));
    });
  }, []);
  if (gone) {
    return fallback;
  }
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 md:px-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-game text-[15px] text-haze">Welcome back,</p>
          <h1 className="truncate font-pixel text-[28px] leading-[1.15] text-white sm:text-[40px]">
            {user ?? <span className="inline-block h-[1em] w-48 animate-pulse bg-plum align-middle" />}
          </h1>
        </div>
        <PixelButton href="/explore" tone="lilac">
          <span className="inline-flex items-center gap-2">
            <Compass size={13} weight="bold" /> Explore
          </span>
        </PixelButton>
        <PixelButton href={edit()}>
          <span className="inline-flex items-center gap-2">
            <Plus size={13} weight="bold" /> Build a town
          </span>
        </PixelButton>
      </div>

      <Shelf
        title="Continue playing"
        hint="Games by other trainers you started, most recent first"
        cards={games?.map(({ city, badges, steps }) => (
          <CityCard key={city.id} city={city} user={user} progress={progress(badges, steps, city.story)} />
        ))}
        empty={
          <Empty title="No games in progress" text="Games you play from Explore show up here, so you can jump back in.">
            <PixelButton href="/explore" small tone="lilac">
              <span className="inline-flex items-center gap-1.5">
                <Compass size={11} weight="bold" /> Find a game
              </span>
            </PixelButton>
          </Empty>
        }
      />

      <Shelf
        title="Your cities"
        hint="Cities you own or build on, last edited first"
        cards={cities?.map((city) => (
          <CityCard key={city.id} city={city} user={user} />
        ))}
        empty={
          <Empty title="No cities yet" text="Build a town in the editor and save it to your account to see it here.">
            <PixelButton href={edit()} small>
              <span className="inline-flex items-center gap-1.5">
                <Plus size={11} weight="bold" /> Build a town
              </span>
            </PixelButton>
          </Empty>
        }
      />
    </div>
  );
}

/** "2 badges · story 3/5" */
function progress(badges: number, steps: number, story: number) {
  return (
    [badges ? `${badges} badge${badges > 1 ? "s" : ""}` : "", story ? `story ${Math.min(steps, story)}/${story}` : ""].filter(Boolean).join(" · ") || "Started"
  );
}

/** A titled row of cards (pulsing placeholders while loading) */
function Shelf({ title, hint, cards, empty }: { title: string; hint: string; cards?: ReactNode[]; empty: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="font-pixel text-[18px] text-candy sm:text-[22px]">{title}</h2>
      <p className="mt-1.5 font-game text-[14px] text-haze">{hint}</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {!cards ? Array.from({ length: 3 }, (_, i) => <div key={i} className="stepped h-80 animate-pulse bg-plum" />) : cards.length ? cards : empty}
      </div>
    </section>
  );
}

/** Empty shelf */
function Empty({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="stepped col-span-full flex flex-col items-center gap-3 bg-plum px-4 py-12 text-center shadow-[inset_0_0_0_3px_var(--color-ridge)]">
      <img src="/site/sprites/anim-517.gif" alt="" width={45} height={43} className="pixelated float h-auto w-16" />
      <b className="font-pixel text-[15px] text-white">{title}</b>
      <p className="max-w-[46ch] font-game text-[15px] text-lilac">{text}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

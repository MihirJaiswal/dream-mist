"use client";

import { openLogin } from "@/components/login";
import { PixelButton } from "@/components/site/landing/pixel";
import { type Card, like, likedCity, me } from "@/lib/api";
import { cn } from "@/lib/utils";
import { GitFork, Heart, LinkSimple, PencilSimple, Play } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/** A game page's buttons: play it, fork it (or edit it when it's yours), like it and copy its link */
export function GameActions({ city }: { city: Card }) {
  const [user, setUser] = useState<string | null>(null);
  const [liked, setLiked] = useState({ liked: false, likes: city.likes });
  //The page is rendered without a session, so whether you liked it is looked up here; the button waits for it (a click could otherwise unlike)
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    me().then(async (account) => {
      if (!live) {
        return;
      }
      setUser(account?.username ?? null);
      if (account) {
        const known = await likedCity(city.id).catch(() => null);
        if (!live) {
          return;
        }
        if (known === null) {
          //Couldn't tell: leave the button off rather than risk removing a like
          return;
        }
        setLiked((current) => ({ liked: known, likes: Math.max(current.likes, known ? 1 : 0) }));
      }
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [city.id]);
  const mine = Boolean(user) && city.owner === user;
  const toggle = async () => {
    if (!user) {
      return openLogin("like");
    }
    if (!ready || busy) {
      return;
    }
    setBusy(true);
    try {
      setLiked(await like(city.id));
    } catch (error) {
      toast.error("Couldn't update your like", { description: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    await navigator.clipboard.writeText(location.href).catch(() => null);
    toast.success("Link copied", { description: "Anyone with it can play this game" });
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PixelButton href={`/play/${city.id}`}>
        <span className="inline-flex items-center gap-2">
          <Play weight="fill" size={13} /> Play
        </span>
      </PixelButton>
      {mine ? (
        <PixelButton href={`/editor#open=${city.id}`} tone="lilac">
          <span className="inline-flex items-center gap-2">
            <PencilSimple size={13} /> Edit
          </span>
        </PixelButton>
      ) : (
        <PixelButton href={`/editor#${user ? "fork" : "remix"}=${city.id}`} tone="lilac">
          <span className="inline-flex items-center gap-2" title="Copy it into your cities and build on top">
            <GitFork size={13} /> Fork
          </span>
        </PixelButton>
      )}
      <button
        onClick={toggle}
        disabled={!ready || busy}
        aria-pressed={liked.liked}
        className={cn(
          "stepped inline-flex h-11 items-center gap-2 bg-plum px-4 font-pixel text-[11px] uppercase tracking-wide text-lilac shadow-[inset_0_0_0_3px_var(--color-ridge)] transition-colors duration-150 ease-[steps(2)] hover:text-white disabled:cursor-wait disabled:opacity-60",
          liked.liked && "text-candy",
        )}
      >
        <Heart size={14} weight={liked.liked ? "fill" : "regular"} /> <span className="tabular-nums">{liked.likes}</span>
      </button>
      <button
        onClick={copy}
        className="stepped inline-flex h-11 items-center gap-2 bg-plum px-4 font-pixel text-[11px] uppercase tracking-wide text-lilac shadow-[inset_0_0_0_3px_var(--color-ridge)] transition-colors duration-150 ease-[steps(2)] hover:text-white"
      >
        <LinkSimple size={14} /> Copy link
      </button>
    </div>
  );
}

"use client";

import { openLogin } from "@/components/login";
import { Badge } from "@/components/site/badge";
import { PixelButton } from "@/components/site/landing/pixel";
import { type Card, edit, like } from "@/lib/api";
import { cn } from "@/lib/utils";
import { GitFork, Heart, PencilSimple, Play } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

/** Relative date */
function ago(time: number) {
  const days = Math.floor((Date.now() - time) / 86_400_000);
  return days < 1 ? "today" : days === 1 ? "yesterday" : days < 30 ? `${days} days ago` : new Date(time).toLocaleDateString();
}

/** Compact number */
function short(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k` : `${value}`;
}

/** Published city card (`progress`: how far you got in it, for the games you're playing) */
export function CityCard({ city: initial, user, progress }: { city: Card; user?: string | null; progress?: string }) {
  const [city, setCity] = useState(initial);
  const mine = city.mine ?? (Boolean(user) && city.owner === user);
  const meta = [
    `${city.width}×${city.height}`,
    city.interiors ? `${city.interiors} interior${city.interiors > 1 ? "s" : ""}` : "",
    city.story ? `${city.story}-step story` : "",
  ].filter(Boolean);
  const toggle = async () => {
    if (!user) {
      return openLogin("like");
    }
    try {
      const result = await like(city.id);
      setCity({ ...city, liked: result.liked, likes: result.likes });
    } catch (error) {
      toast.error("Couldn't update your like", { description: (error as Error).message });
    }
  };
  return (
    <article className="group stepped flex min-w-0 flex-col bg-ridge p-[3px] transition-colors duration-150 ease-[steps(2)] hover:bg-wisteria">
      <div className="stepped flex flex-1 flex-col bg-plum">
        <a href={`/g/${city.id}`} className="relative block aspect-[16/10] overflow-hidden bg-abyss" title={`About ${city.name}`}>
          {city.thumb ? (
            <img
              src={city.thumb}
              alt={`Map of ${city.name}`}
              width={480}
              height={300}
              loading="lazy"
              className="flyover pixelated h-full w-full object-cover"
            />
          ) : (
            <div className="pixelated grid h-full w-full place-items-center bg-[url(/site/loaderbg.png)] bg-cover bg-center">
              <img src="/site/dreammist.png" alt="" width={48} height={48} className="pixelated" />
            </div>
          )}
          <span className="absolute bottom-2.5 right-2.5 inline-flex h-7 items-center gap-1.5 bg-candy px-3 font-pixel text-[11px] uppercase tracking-wide text-candy-ink opacity-0 transition-opacity duration-150 ease-[steps(2)] group-hover:opacity-100">
            <Play weight="fill" size={11} /> Play
          </span>
        </a>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate font-pixel text-[14px] text-white">
              <a href={`/g/${city.id}`} className="hover:text-candy">
                {city.name}
              </a>
            </h3>
            {mine ? <Badge className="bg-candy text-candy-ink">Yours</Badge> : null}
          </div>
          <p className="font-game text-[13px] text-haze">
            by {city.owner} · {ago(city.publishedAt || city.updated)}
          </p>
          {city.description ? <p className="line-clamp-2 font-game text-[14px] text-lilac">{city.description}</p> : null}
          {city.forkOf ? (
            <a href={`/g/${city.forkOf.id}`} className="inline-flex min-h-6 items-center gap-1 self-start font-game text-[13px] text-haze hover:text-white">
              <GitFork size={12} /> Forked from {city.forkOf.name} by {city.forkOf.owner}
            </a>
          ) : null}
          <div className="flex flex-wrap gap-1">
            {progress ? <Badge className="bg-wisteria text-wisteria-ink">{progress}</Badge> : null}
            {meta.map((text) => (
              <Badge key={text}>{text}</Badge>
            ))}
          </div>
          <div className="mt-auto flex items-center gap-2.5 pt-4">
            <PixelButton href={`/play/${city.id}`} small>
              <span className="inline-flex items-center gap-1.5">
                <Play weight="fill" size={11} /> {progress ? "Continue" : "Play"}
              </span>
            </PixelButton>
            {mine ? (
              <PixelButton href={edit(`open=${city.id}`)} tone="lilac" small>
                <span className="inline-flex items-center gap-1.5">
                  <PencilSimple size={11} /> Edit
                </span>
              </PixelButton>
            ) : (
              <PixelButton href={edit(`fork=${city.id}`)} tone="lilac" small>
                <span className="inline-flex items-center gap-1.5" title="Copy it into your cities and build on top">
                  <GitFork size={11} /> Fork
                </span>
              </PixelButton>
            )}
            <span className="ml-auto flex items-center gap-2.5 font-game text-[13px] text-haze tabular-nums">
              <span className="inline-flex items-center gap-1" title="Plays">
                <Play size={12} aria-hidden="true" /> {short(city.plays)}
                <span className="sr-only"> plays</span>
              </span>
              <span className="inline-flex items-center gap-1" title="Forks">
                <GitFork size={12} aria-hidden="true" /> {short(city.forks)}
                <span className="sr-only"> forks</span>
              </span>
              <button
                onClick={toggle}
                aria-pressed={Boolean(city.liked)}
                title={city.liked ? "Unlike" : "Like"}
                aria-label={`Like (${city.likes})`}
                className={cn(
                  "-mx-1.5 inline-flex min-h-6 min-w-6 items-center justify-center gap-1 px-1.5 transition-colors duration-150 ease-[steps(2)] hover:text-candy pointer-coarse:min-h-11 pointer-coarse:min-w-11",
                  city.liked && "text-candy",
                )}
              >
                <Heart size={13} weight={city.liked ? "fill" : "regular"} /> {short(city.likes)}
              </button>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

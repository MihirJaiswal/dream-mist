"use client";

import type { Card } from "@/lib/api";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useRef } from "react";
import { useLatestTowns } from "./latest-towns";
import { PixelButton } from "./pixel";
import { Heading } from "./sprite";

/** One town in the strip: its map, its name and who made it */
function Town({ city }: { city: Card }) {
  return (
    <li className="w-[260px] shrink-0 snap-start sm:w-[300px]">
      <a href={`/g/${city.id}`} className="group stepped block bg-ridge p-[3px] transition-colors duration-150 ease-[steps(2)] hover:bg-wisteria">
        <span className="stepped block bg-plum">
          <span className="relative block aspect-[16/10] overflow-hidden bg-abyss">
            {city.thumb ? (
              <img src={city.thumb} alt={`Map of ${city.name}`} width={300} height={188} loading="lazy" className="flyover pixelated size-full object-cover" />
            ) : (
              <span className="pixelated grid size-full place-items-center bg-[url(/site/loaderbg.png)] bg-cover bg-center">
                <img src="/site/dreammist.png" alt="" width={48} height={48} className="pixelated" />
              </span>
            )}
          </span>
          <span className="block px-3.5 pb-3 pt-2.5">
            <span className="block truncate font-pixel text-[13px] text-white">{city.name}</span>
            <span className="mt-1 block truncate font-game text-[14px] text-haze">by {city.author || city.owner}</span>
          </span>
        </span>
      </a>
    </li>
  );
}

/** Placeholder the size of a town while they load */
function Skeleton() {
  return (
    <li className="w-[260px] shrink-0 sm:w-[300px]" aria-hidden="true">
      <span className="stepped block bg-ridge p-[3px]">
        <span className="stepped block bg-plum">
          <span className="block aspect-[16/10] animate-pulse bg-plum-hi" />
          <span className="block px-3.5 pb-3 pt-2.5">
            <span className="block h-[13px] w-2/3 bg-plum-hi" />
            <span className="mt-2.5 block h-[12px] w-1/3 bg-plum-hi" />
          </span>
        </span>
      </span>
    </li>
  );
}

/**
 * The newest towns people published, in a row you swipe or scroll (it snaps town by town). The real proof people make games with it.
 * Says "this week" only when every town shown really is from this week
 */
export function TownsStrip() {
  const latest = useLatestTowns();
  const cities = latest?.cities;
  const recent = latest?.recent ?? false;
  const row = useRef<HTMLUListElement>(null);
  if (cities && !cities.length) {
    return null;
  }
  const scroll = (direction: number) => row.current?.scrollBy({ left: direction * 316, behavior: "smooth" });

  return (
    <section className="border-b-[3px] border-seam bg-abyss py-14 sm:py-16">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 md:px-6">
        <Heading sign="Explore · New towns" align="left">
          {recent ? "Built this week by trainers" : "Fresh from other trainers"}
        </Heading>
        <div className="flex items-center gap-3">
          <div className="hidden gap-2 sm:flex">
            {[
              { direction: -1, label: "Previous towns", Icon: CaretLeft },
              { direction: 1, label: "More towns", Icon: CaretRight },
            ].map(({ direction, label, Icon }) => (
              <button
                key={label}
                onClick={() => scroll(direction)}
                aria-label={label}
                className="stepped grid size-11 place-items-center bg-plum text-lilac shadow-[inset_0_0_0_3px_var(--color-ridge)] transition-colors duration-150 ease-[steps(2)] hover:text-white"
              >
                <Icon size={18} weight="bold" />
              </button>
            ))}
          </div>
          <PixelButton href="/explore" tone="lilac" small>
            See all games
          </PixelButton>
        </div>
      </div>
      <ul
        ref={row}
        className="mx-auto mt-10 flex max-w-7xl snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-4 [scrollbar-color:var(--color-ridge)_transparent] md:scroll-px-6 md:px-6"
        aria-label="Latest towns"
        aria-busy={!cities}
      >
        {cities ? cities.map((city) => <Town key={city.id} city={city} />) : [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} />)}
      </ul>
    </section>
  );
}

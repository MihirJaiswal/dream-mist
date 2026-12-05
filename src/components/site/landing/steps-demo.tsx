"use client";

import { cn } from "@/lib/utils";
import { type CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from "react";

/** The three steps of making a game, shown on the screen one after another */
const phases = [
  {
    key: "paint",
    mode: "Editor · Tiles",
    title: "Paint your town",
    text: "Brush real Hoenn tiles, or start from any of the 60 towns and routes of the games.",
    ms: 4200,
  },
  {
    key: "people",
    mode: "Editor · People",
    title: "Fill it with people and a story",
    text: "Place trainers, a Professor and wild Pokémon. Write who says what, and which road opens when.",
    ms: 4200,
  },
  {
    key: "play",
    mode: "▶ Playing",
    title: "Press Play and share the link",
    text: "Walk into it right away, then send the link to friends, or invite them to build it with you.",
    ms: 6000,
  },
] as const;

/** What the Professor says once you press Play */
const line = "Welcome to Oldale Town! Did you really build all of this?";

/**
 * Everything on the screen is placed in the map picture's own pixels (Oldale Town, 640 by 640, 32px tiles) and drawn at
 * --s / 2 of them: 1 on phones (the GBA's own size), 2 from sm up. So every pixel stays a whole number of screen pixels
 */
const at = (x: number, y: number): CSSProperties => ({
  left: `calc(50% + (${x}px - 320px) * var(--s) / 2)`,
  top: `calc(50% + (${y}px - 320px) * var(--s) / 2)`,
});

/** Overworld people from the game's sprite sheet (16 by 32 frames): where their first frame facing down is */
const townsfolk = [
  { name: "Prof. Birch", x: 0, y: 2144, mapX: 192, mapY: 224 },
  { name: "May", x: 0, y: 1760, mapX: 448, mapY: 224, alert: true },
  { name: "Youngster", x: 0, y: 3360, mapX: 288, mapY: 320 },
  { name: "Lass", x: 0, y: 1152, mapX: 384, mapY: 352 },
];
/** Pokémon standing around, with their own overworld sprites (32px frames) */
const pokemon = [
  { id: 263, mapX: 192, mapY: 352 },
  { id: 25, mapX: 448, mapY: 288 },
];

const motion = (changed: () => void) => {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** Is motion reduced (false while prerendering) */
function useReducedMotion() {
  return useSyncExternalStore(
    motion,
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** A person from the overworld sheet, one 16 by 32 frame drawn at --s */
function Person({ x, y, className, style }: { x: number; y: number; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={cn("demo-person absolute block", className)}
      style={{ "--fx": `${x}px`, "--fy": `${y}px`, ...style } as CSSProperties}
      aria-hidden="true"
    />
  );
}

/** A Pokémon's overworld sprite (eight 32px frames on two rows), facing down and stepping in place */
function Overworld({ id, className, style }: { id: number; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={cn("demo-overworld absolute block", className)}
      style={{ backgroundImage: `url(/game/followers/${id}.png)`, ...style }}
      aria-hidden="true"
    />
  );
}

/** The Professor's line typed one letter at a time (all at once when motion is reduced) */
function Typed({ text, instant }: { text: string; instant: boolean }) {
  const [shown, setShown] = useState(instant ? text.length : 0);
  useEffect(() => {
    if (instant) {
      return;
    }
    const timer = setInterval(() => setShown((n) => (n >= text.length ? (clearInterval(timer), n) : n + 1)), 38);
    return () => clearInterval(timer);
  }, [text, instant]);
  const count = instant ? text.length : shown;
  return (
    <>
      {text.slice(0, count)}
      <span className={cn("ml-1 text-[#e05070]", count >= text.length ? "blink" : "opacity-0")}>▼</span>
    </>
  );
}

/**
 * How it works, shown working: a GBA window playing the three steps on Oldale Town (painting it, filling it with people, playing it)
 * beside a Gen 3 menu of the steps, its ▶ cursor on the one playing. Plays by itself while on screen, in steps like the games;
 * picking a step shows it. Reduced motion shows the finished town
 */
export function StepsDemo() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const [picked, setPicked] = useState(false);
  const [visible, setVisible] = useState(false);
  //Painting restarts once it first comes into view, so nobody misses it
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const shown = reduced && !picked ? 2 : phase;
  const current = phases[shown];

  //Only play while it's on screen
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) {
          setSeen(true);
        }
      },
      { threshold: 0.3 },
    );
    if (root.current) {
      observer.observe(root.current);
    }
    return () => observer.disconnect();
  }, []);

  //Move on to the next step when this one has played
  useEffect(() => {
    if (reduced || !visible) {
      return;
    }
    const timer = setTimeout(() => setPhase((p) => (p + 1) % phases.length), phases[phase].ms);
    return () => clearTimeout(timer);
  }, [phase, reduced, visible]);

  const pick = (index: number) => {
    setPicked(true);
    setPhase(index);
  };

  return (
    <div ref={root} className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
      {/* The game window */}
      <div className="demo-frame stepped mx-auto w-full max-w-[506px] bg-ridge p-[3px] shadow-[8px_8px_0_#0b0616]">
        <div className="stepped bg-abyss p-2 pt-0">
          <p className="flex items-center justify-between px-1 py-2 font-pixel text-[10px] uppercase tracking-[0.12em] text-haze">
            <span>Oldale Town</span>
            <span className="text-lilac">{current.mode}</span>
          </p>
          <div className="demo-screen relative overflow-hidden border-2 border-ink bg-[#6aa878]" role="img" aria-label={`DreamMist demo: ${current.title}`}>
            <img
              src="/site/maps/oldale-town.png"
              alt=""
              width={640}
              height={640}
              loading="lazy"
              className="demo-map pixelated absolute max-w-none"
              style={at(0, 0)}
            />

            {shown === 0 ? (
              <div key={`paint-${seen}`} className="absolute inset-0" aria-hidden="true">
                {/* Unpainted ground, rolling down one row of tiles at a time while the tile cursor sweeps along its edge */}
                <div className="demo-cover absolute inset-0">
                  <div className="demo-sweep absolute inset-x-0 top-0 h-0">
                    <span className="demo-cursor absolute right-0 top-0 block -translate-y-full" />
                  </div>
                </div>
                <div className="absolute right-1.5 top-1.5 grid grid-cols-3 gap-px border-2 border-ink bg-plum p-0.5 sm:right-2 sm:top-2 sm:gap-0.5 sm:p-1">
                  {["#5ca860", "#90c878", "#e8d8a0", "#c86048", "#5878c8", "#a07848"].map((color, i) => (
                    <span key={color} className={cn("size-2.5 sm:size-4", i === 0 && "outline-2 outline-white")} style={{ background: color }} />
                  ))}
                </div>
              </div>
            ) : null}

            {shown > 0 ? (
              <div key={`people-${shown}`} className="absolute inset-0" aria-hidden="true">
                {townsfolk.map((person, i) => (
                  <span
                    key={person.name}
                    className={cn("absolute", shown === 1 && "demo-pop")}
                    style={{ ...at(person.mapX, person.mapY), animationDelay: `${0.3 + i * 0.45}s` }}
                  >
                    <Person x={person.x} y={person.y} className="relative" />
                    {person.alert && shown === 1 ? (
                      <img
                        src="/game/sprites/exclamation.png"
                        alt=""
                        width={16}
                        height={16}
                        className="pixelated demo-pop absolute left-0 top-[calc(-16px*var(--s))] size-[calc(16px*var(--s))]"
                        style={{ animationDelay: "2.6s" }}
                      />
                    ) : null}
                  </span>
                ))}
                {pokemon.map(({ id, mapX, mapY }, i) => (
                  <span
                    key={id}
                    className={cn("absolute", shown === 1 && "demo-pop")}
                    style={{ ...at(mapX, mapY), animationDelay: `${0.3 + (townsfolk.length + i) * 0.45}s` }}
                  >
                    <Overworld id={id} className="relative" />
                  </span>
                ))}
              </div>
            ) : null}

            {shown === 2 ? (
              <div key="play" className="absolute inset-0" aria-hidden="true">
                {/* You walk in from the left, Mudkip following */}
                <span className="demo-walk absolute" style={at(96, 256)}>
                  <Overworld id={258} className="demo-follow left-[calc(-24px*var(--s))] top-[calc(4px*var(--s))]" />
                  <Person x={288} y={384} className="demo-stride relative" />
                </span>
                <div className="dialogue absolute inset-x-1.5 bottom-1.5 px-2 pb-1.5 pt-1 sm:inset-x-3 sm:bottom-3 sm:px-4 sm:pb-3 sm:pt-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-[#6a50a8] sm:text-[12px]">Professor</p>
                  <p className="min-h-[2.5em] text-[11px] leading-snug sm:text-[17px]">
                    <Typed key={`${picked}-${phase}`} text={line} instant={reduced} />
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* The steps, as a Gen 3 menu with its ▶ cursor on the one playing */}
      <div role="tablist" aria-label="How it works" aria-orientation="vertical" className="gba-menu mx-auto w-full max-w-xl p-2 sm:p-3">
        {phases.map(({ key, title, text }, i) => {
          const active = i === shown;
          return (
            <button
              key={key}
              role="tab"
              aria-selected={active}
              onClick={() => pick(i)}
              className={cn(
                "group flex w-full items-start gap-3 border-b-2 border-dotted border-[#c8c8d8] px-2 py-4 text-left last:border-b-0 sm:px-3",
                active ? "text-[#303040]" : "text-[#8a8aa0] hover:text-[#303040]",
              )}
            >
              <span className={cn("pt-0.5 font-pixel text-[14px] text-[#e05070]", active ? "blink" : "invisible")} aria-hidden="true">
                ▶
              </span>
              <span className="min-w-0">
                <span className="block font-pixel text-[14px] leading-snug sm:text-[16px]">
                  <span className="mr-2 opacity-60">{i + 1}</span>
                  {title}
                </span>
                <span className={cn("mt-1.5 block font-game text-[15px] leading-relaxed", active ? "text-[#505068]" : "text-[#9a9ab0]")}>{text}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

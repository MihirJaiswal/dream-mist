"use client";

import { useEditor, useSession } from "@/components/editor/hooks";
import { useSpeaker } from "@/components/editor/overlays";
import { share } from "@/components/editor/share-dialogs";
import { brushes } from "@/game/brushes";
import { library, type Npc, storage } from "@/game/data";
import { trainer } from "@/game/trainer";
import { cn } from "@/lib/utils";
import { Minus, Plus, X } from "@phosphor-icons/react";
import { useEffect, useState, useSyncExternalStore } from "react";

//=================================================================================================
// Opening the tour

/** Tour state: open or not, shared with the city menu */
let open = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => (listeners.add(listener), () => void listeners.delete(listener));
const setOpen = (value: boolean) => ((open = value), listeners.forEach((listener) => listener()));

/** Start the getting started tour (city menu) */
export function startTour() {
  storage.set("tour", "");
  setOpen(true);
}

/** Brand new players see the tour on their first visit: no trainer yet, and at most the starter town saved */
function firstVisit() {
  return storage.get("tour", "") === "" && !trainer.exists && library.list().length <= 1;
}

//=================================================================================================
// Steps

/** What new people and Pokémon say before you change it */
const defaults = ["Welcome to our town!", "Pika pika!"];

/** Town at the start of the tour, to notice what changed */
type Start = { name: string; ground: number[]; npcs: Set<string> };

/** Who stands where: people have no id, and undo/redo rebuilds them, so their tile tells them apart */
const spot = ({ x, y }: Npc) => `${x},${y}`;

/** Guided first build: name the town, paint a path, add someone, give them a line, then play and talk to them */
export function Tour() {
  const session = useSession();
  const editor = useEditor();
  const speaker = useSpeaker();
  const shown = useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
  const [start, setStart] = useState<null | Start>(null);
  const [talked, setTalked] = useState(false);
  //Folded down to its header, to see more of the map
  const [small, setSmall] = useState(false);

  //Open by itself once for new players
  useEffect(() => {
    if (session.ready && !session.visiting && firstVisit()) {
      setOpen(true);
    }
  }, [session.ready, session.visiting]);

  //Remember the town as it was when the tour opened
  if (shown && !start && session.ready) {
    setStart({ name: session.city.name, ground: [...session.city.layers.ground], npcs: new Set(session.city.npcs.map(spot)) });
  }
  if (!shown && start) {
    setStart(null);
    setTalked(false);
  }
  if (!shown || !start || !editor || session.visiting) {
    return null;
  }

  //Progress, read from the town itself
  const city = session.city;
  const added = city.npcs.filter((npc) => !start.npcs.has(spot(npc)));
  const speaking = added.find((npc) => npc.dialogue.trim() && !defaults.includes(npc.dialogue.trim()) && npc.dialogue.trim() !== `Welcome to ${city.name}!`);
  const friend = speaking ?? added[0];
  const painted = city.layers.ground.filter((value, i) => value !== start.ground[i]).length;
  if (!talked && session.mode === "play" && friend && speaker === friend.name) {
    setTalked(true);
  }

  const close = (result: "done" | "skipped") => (storage.set("tour", result), setOpen(false));
  const build = async () => (session.mode === "edit" ? undefined : await session.setMode("edit"));
  const steps = [
    {
      title: "Name your town",
      done: city.name !== start.name,
      hint: "Click the name at the top left and type a new one.",
      show: async () => {
        await build();
        const input = document.querySelector<HTMLInputElement>("[aria-label='City name']");
        input?.focus();
        input?.select();
      },
    },
    {
      title: "Paint a path",
      done: painted >= 3,
      hint: "Drag across the map with the Sand path brush.",
      show: async () => (await build(), editor.use(brushes.find(({ name }) => name === "Sand path")!)),
    },
    {
      title: "Add someone",
      done: added.length > 0,
      hint: "On the People layer, click an empty tile on the map.",
      show: async () => (await build(), editor.select("npc"), editor.setAdding("person")),
    },
    {
      title: "Give them a line",
      done: Boolean(speaking),
      hint: "Type what they say in the Dialogue box of the side panel.",
      show: async () => {
        await build();
        editor.select("npc");
        editor.selectNpc(city.npcs.indexOf(friend!));
        //Focus the Dialogue box once the panel shows them
        requestAnimationFrame(() =>
          [...document.querySelectorAll("label")]
            .find(({ textContent }) => textContent === "Dialogue")
            ?.closest("div.grid")
            ?.querySelector("textarea")
            ?.focus(),
        );
      },
    },
    {
      title: "Play and talk to them",
      done: talked,
      hint: "Walk up to them and press Space.",
      show: () => {
        //Start right below them, facing up
        const below = { x: friend!.x, y: friend!.y + 1 };
        return session.playFrom(session.map.inside(below) ? below : null);
      },
    },
  ];
  const current = steps.findIndex(({ done }) => !done);
  const count = steps.filter(({ done }) => done).length;
  //A step needs the ones before it (you can't talk to someone you haven't added)
  const ready = (index: number) => index < 3 || (index === 3 ? added.length > 0 : Boolean(speaking));

  return (
    // Top left of the map, beside the name field and the side panel the steps point to (the map controls and the game's
    // dialogue box keep the bottom); same violet surfaces and lines as the editor, with the site's chunky pixel frame
    <section
      aria-label="Getting started"
      className="absolute left-3 top-3 z-20 max-h-[calc(100%-1.5rem)] w-[min(20rem,calc(100%-1.5rem))] overflow-y-auto overscroll-contain border-4 border-[#0b0616] bg-popover text-foreground shadow-[inset_0_4px_0_var(--color-input),6px_6px_0_#0b0616]"
    >
      <div className="h-1.5 bg-ring" aria-hidden="true" />
      <header className="flex items-center gap-3 px-3 pt-3">
        {/* The dream potion (its black background melts into the panel) */}
        <img src="/site/potion.avif" alt="" width={56} height={63} className="pixelated float h-16 w-auto shrink-0 mix-blend-screen" />
        <div className="min-w-0 flex-1">
          <b className="block font-pixel text-[14px] leading-snug font-normal">{current < 0 ? "You made a game!" : "Your first game"}</b>
          <span className="font-game text-[13px] tabular-nums text-subtle-fg">
            {count} of {steps.length} done
          </span>
        </div>
        <div className="flex shrink-0 gap-1 self-start">
          <button
            aria-label={small ? "Show the steps" : "Hide the steps"}
            title={small ? "Show the steps" : "Hide the steps"}
            onClick={() => setSmall(!small)}
            className="stepped grid size-7 place-items-center bg-[#0b0616]/60 text-muted-foreground hover:text-foreground"
          >
            {small ? <Plus size={14} weight="bold" /> : <Minus size={14} weight="bold" />}
          </button>
          <button
            aria-label="Close the guide"
            title="Close the guide"
            onClick={() => close(current < 0 ? "done" : "skipped")}
            className="stepped grid size-7 place-items-center bg-[#0b0616]/60 text-muted-foreground hover:text-foreground"
          >
            <X size={14} weight="bold" />
          </button>
        </div>
      </header>
      {/* One block per step, filled pink when done */}
      <div className="mx-3 mt-3 grid grid-cols-5 gap-1" aria-hidden="true">
        {steps.map(({ title, done }) => (
          <span key={title} className={cn("h-2", done ? "bg-ring" : "bg-[#0b0616]")} />
        ))}
      </div>
      {small ? (
        <div className="h-3" />
      ) : current < 0 ? (
        <div className="grid gap-3 p-3">
          {/* The success moment: a GBA text box pops in once (still under reduced motion) */}
          <p role="status" className="tour-done font-pixel text-[13px] uppercase">
            All done!
          </p>
          <p className="font-game text-[14px] leading-relaxed text-muted-foreground">
            Someone in your town now talks to visitors. Share it with a friend, or keep building: add a house, a trainer, or a story.
          </p>
          <div className="flex gap-2">
            <button onClick={() => (close("done"), share())} className={cn(action, "flex-1 bg-ring text-[#2a0a1e]")}>
              Share it
            </button>
            <button onClick={async () => (close("done"), await build())} className={cn(action, "flex-1 bg-[#b9a6ff] text-[#1c1240]")}>
              Keep building
            </button>
          </div>
        </div>
      ) : (
        <ol className="grid gap-1 p-3">
          {steps.map((step, index) => (
            <li key={step.title} className={cn("border-l-4 px-2.5 py-2", index === current ? "border-ring bg-muted" : "border-transparent")}>
              <div className="flex items-center gap-2.5">
                {/* A Poké Ball for each step: caught when done, wobbling for the one to do now */}
                <img
                  src="/site/sprites/ball-poke.png"
                  alt=""
                  width={16}
                  height={16}
                  className={cn("pixelated size-5 shrink-0", !step.done && index !== current && "opacity-30 grayscale", index === current && "tour-wobble")}
                />
                <span
                  className={cn("font-game text-[14px]", step.done ? "text-subtle-fg line-through" : index === current ? "text-foreground" : "text-subtle-fg")}
                >
                  {step.title}
                </span>
              </div>
              {index === current ? (
                <div className="mt-2 flex items-center gap-2 pl-[30px]">
                  <p className="flex-1 font-game text-[13px] leading-snug text-muted-foreground">{step.hint}</p>
                  {ready(index) ? (
                    <button onClick={() => void step.show()} className={cn(action, "shrink-0 bg-ring px-2.5 py-1.5 text-[#2a0a1e]")}>
                      Show me
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Chunky pixel button of the guide */
const action =
  "border-[3px] border-[#0b0616] px-3 py-2 font-pixel text-[11px] uppercase tracking-wide shadow-[3px_3px_0_#0b0616] transition-[translate,box-shadow] duration-100 ease-[steps(2)] hover:-translate-y-0.5 hover:shadow-[3px_5px_0_#0b0616] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

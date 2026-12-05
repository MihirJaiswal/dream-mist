"use client";

import { useEditor, useSession } from "@/components/editor/hooks";
import { targetIcons } from "@/components/editor/icons";
import { Pane, TextInput, Tip } from "@/components/editor/widgets";
import { generateMap } from "@/components/editor/generate-map";
import { addOutdoor, regionMap } from "@/components/editor/region-map";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type Target, targets, templates } from "@/game/editor/constants";
import { ui } from "@/game/ui-bridge";
import { cn } from "@/lib/utils";
import { DoorOpen, Eye, EyeSlash, GlobeHemisphereWest, Lock, LockOpen, MapTrifold, Path, Plus, Sparkle, Trash } from "@phosphor-icons/react";

/** Maps of the city: outside and interiors */
export function MapsPane() {
  const session = useSession();
  const editor = useEditor();
  const world = session.city;
  const row = (id: string, name: string, outdoor = false) => {
    const active = editor.mapId === id;
    const Icon = !id ? MapTrifold : outdoor ? Path : DoorOpen;
    return (
      <div
        key={id || "outside"}
        role="button"
        tabIndex={0}
        title={!id ? "Edit the outside map" : outdoor ? "Edit this outdoor map" : "Edit this interior"}
        onClick={() => !active && session.openArea(id)}
        onKeyDown={(event) => ["Enter", " "].includes(event.key) && event.target === event.currentTarget && (event.preventDefault(), session.openArea(id))}
        className={cn(
          "group flex h-8 items-center gap-2 rounded-md px-2 pointer-coarse:h-10 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
          active && "bg-muted text-foreground",
        )}
      >
        <Icon size={16} className="shrink-0" />
        {active && id ? (
          <TextInput
            aria-label="Map name"
            value={name}
            maxLength={30}
            onCommit={(value) => editor.renameInterior(value)}
            onClick={(event) => event.stopPropagation()}
            className="h-6 border-transparent bg-transparent px-1 text-sm shadow-none focus-visible:border-input"
          />
        ) : (
          <span className="flex-1 truncate">{name}</span>
        )}
        {id ? (
          <Tip label="Delete map">
            <button
              aria-label="Delete map"
              onClick={async (event) => {
                event.stopPropagation();
                if (
                  await ui.confirm(`Delete ${name}?`, {
                    text: outdoor
                      ? "Its people and everything built on it go too. Undo brings it back."
                      : "Doors leading to this interior will be removed too.",
                    action: "Delete",
                    danger: true,
                  })
                ) {
                  editor.removeInterior(id);
                }
              }}
              className="grid size-6 place-items-center rounded text-subtle-fg opacity-0 hover:text-destructive group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
            >
              <Trash size={14} />
            </button>
          </Tip>
        ) : null}
      </div>
    );
  };
  return (
    <Pane
      title="Maps"
      action={
        <div className="flex items-center gap-0.5">
          <Tip label="Region map" description="Routes and towns, joined where they touch">
            <button
              aria-label="Region map"
              onClick={() => regionMap()}
              className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <GlobeHemisphereWest size={14} />
            </button>
          </Tip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                title="Add a map"
                className="flex h-6 items-center gap-1 rounded px-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus size={12} />
                Map
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="text-xs text-subtle-fg">Outdoors, joined at the edge</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => addOutdoor("route")}>
                <Path />
                Route
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => addOutdoor("town")}>
                <MapTrifold />
                Town
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => generateMap()}>
                <Sparkle />
                Generate…
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs text-subtle-fg">Interiors, through a door</DropdownMenuLabel>
              {templates.map(({ key, label }) => (
                <DropdownMenuItem key={key} onSelect={async () => session.openArea((await session.newInterior(key)).id)}>
                  <DoorOpen />
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      }
    >
      <div className="grid gap-0.5">
        {row("", "Outside")}
        {world.interiors.filter(({ outdoor }) => outdoor).map((map) => row(map.id, map.name, true))}
        {world.interiors.filter(({ outdoor }) => !outdoor).map((map) => row(map.id, map.name))}
      </div>
    </Pane>
  );
}

/** Layers: tile layers (drawn top to bottom) and gameplay layers */
export function LayersPane() {
  const editor = useEditor();
  const row = (key: Target) => {
    const index = targets.findIndex((target) => target.key === key);
    const { label, hint } = targets[index];
    const Icon = targetIcons[key];
    const active = editor.target === key;
    const hidden = editor.isHidden(key);
    const locked = editor.isLocked(key);
    const toggle = "grid size-6 place-items-center rounded text-subtle-fg hover:text-foreground";
    return (
      <div
        key={key}
        role="button"
        tabIndex={0}
        title={hint}
        onClick={() => editor.select(key)}
        onKeyDown={(event) => ["Enter", " "].includes(event.key) && (event.preventDefault(), editor.select(key))}
        className={cn(
          "group flex h-8 items-center gap-2 rounded-md px-2 pointer-coarse:h-10 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
          active && "bg-muted text-foreground",
          hidden && "opacity-50",
        )}
      >
        <Icon size={16} className="shrink-0" weight={active ? "fill" : "regular"} />
        <span className="flex-1 truncate">{label}</span>
        <span
          className={cn(
            "flex items-center opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100",
            (hidden || locked) && "opacity-100",
          )}
        >
          {editor.canHide(key) ? (
            <button
              aria-label={hidden ? "Show layer" : "Hide layer"}
              title={hidden ? "Show layer" : "Hide layer"}
              onClick={(event) => (event.stopPropagation(), editor.toggleHidden(key))}
              className={toggle}
            >
              {hidden ? <EyeSlash size={14} /> : <Eye size={14} />}
            </button>
          ) : (
            <span className="size-6" />
          )}
          <button
            aria-label={locked ? "Unlock layer" : "Lock layer"}
            title={locked ? "Unlock layer" : "Lock layer"}
            onClick={(event) => (event.stopPropagation(), editor.toggleLocked(key))}
            className={toggle}
          >
            {locked ? <Lock size={14} /> : <LockOpen size={14} />}
          </button>
        </span>
        {index < 9 ? <kbd className="w-4 text-center font-mono text-[11px] text-subtle-fg">{index + 1}</kbd> : <span className="w-4" />}
      </div>
    );
  };
  return (
    <Pane title="Layers" hint="drawn top to bottom">
      <div className="grid gap-0.5">{(["above", "decor", "ground"] as Target[]).map(row)}</div>
      <p className="mb-1 mt-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-subtle-fg">Gameplay</p>
      <div className="grid gap-0.5">{(["solid", "zone", "story", "event", "door", "npc", "spawn"] as Target[]).map(row)}</div>
    </Pane>
  );
}

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** Gen 3 sprite, the same ones the game uses */
export const sprite = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/ruby-sapphire/${id}.png`;

/** Animated Gen 5 sprite (natural size in pixels, drawn at `scale`) */
export function Anim({
  id,
  w,
  h,
  scale = 3,
  back = false,
  className,
}: {
  id: number;
  w: number;
  h: number;
  scale?: number;
  back?: boolean;
  className?: string;
}) {
  return <img src={`/site/sprites/anim-${back ? "back-" : ""}${id}.gif`} alt="" width={w * scale} height={h * scale} className={cn("pixelated", className)} />;
}

/** HP bar over a Pokémon on the stage */
export function Hp({ name, level, value }: { name: string; level: number; value: number }) {
  return (
    <div className="stepped w-32 bg-plum px-2 py-1.5 font-game text-[12px] text-white sm:w-36">
      <div className="flex justify-between">
        <span>{name}</span>
        <span>Lv{level}</span>
      </div>
      <div className="mt-1 h-2 bg-ink p-px">
        <div className="h-full" style={{ width: `${value}%`, background: value > 50 ? "#5ee07a" : value > 20 ? "#f8c030" : "#f05038" }} />
      </div>
    </div>
  );
}

/**
 * Section heading: the games' cream location sign ("Route 101"), then a big pixel title with a hard shadow and a line under it.
 * `align` varies the composition from section to section
 */
export function Heading({
  sign,
  lead,
  children,
  align = "center",
  className,
}: {
  sign: string;
  lead?: ReactNode;
  children: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col", align === "center" ? "items-center text-center" : "items-start text-left", className)}>
      <p className="route-sign">{sign}</p>
      <h2 className="mt-4 max-w-[18ch] text-balance font-pixel text-[28px] leading-[1.15] text-white [text-shadow:4px_4px_0_#0b0616] sm:text-[42px]">
        {children}
      </h2>
      {lead ? <p className="mt-4 max-w-[52ch] font-game text-[16px] leading-relaxed text-lilac">{lead}</p> : null}
    </div>
  );
}

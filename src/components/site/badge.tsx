import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

/** Small pixel tag (map size, interiors, story) */
export function Badge({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("inline-flex items-center gap-1 bg-plum-hi px-1.5 py-0.5 font-game text-[12px] text-lilac tabular-nums", className)} {...props} />;
}

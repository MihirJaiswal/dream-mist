import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

/** Pixel text field on the night sky */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "stepped h-11 w-full bg-plum px-4 font-game text-[15px] text-white shadow-[inset_0_0_0_3px_var(--color-ridge)] placeholder:text-haze focus-visible:shadow-[inset_0_0_0_3px_#f06aa6] focus-visible:outline-none",
        className,
      )}
      {...props}
    />
  );
}

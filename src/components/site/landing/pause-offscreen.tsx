"use client";

import { useEffect } from "react";

/**
 * Pauses the looping animations of landing sections that are scrolled out of view (globals.css stops every animation under [data-offscreen]),
 * so only what's on screen moves. Renders nothing
 */
export function PauseOffscreen() {
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-landing] > section");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          (target as HTMLElement).toggleAttribute("data-offscreen", !isIntersecting);
        }
      },
      { rootMargin: "100px 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => {
      observer.disconnect();
      sections.forEach((section) => section.removeAttribute("data-offscreen"));
    };
  }, []);
  return null;
}

/** Keyboard shortcut labels for the platform: ⌘ and ⇧ on Apple devices, Ctrl+ and Shift+ elsewhere */
export const mac = typeof navigator !== "undefined" && /mac|iphone|ipad|ipod/i.test(navigator.userAgent);

/** The command key: "⌘" on a Mac, "Ctrl+" elsewhere */
export const mod = mac ? "⌘" : "Ctrl+";

/**
 * A shortcut written the Mac way ("⌘K", "⇧⌘Z", "⌘ C / ⌘ X") shown for this platform. Elsewhere ⌘ becomes Ctrl+ and ⇧ becomes
 * Shift+, with Ctrl first ("⇧ ⌘ Z" → "Ctrl+Shift+Z")
 */
export function keyLabel(shortcut: string) {
  if (mac) {
    return shortcut;
  }
  return shortcut
    .replace(/⇧\s?⌘\s?|⌘\s?⇧\s?/g, "Ctrl+Shift+")
    .replace(/⌘\s?/g, "Ctrl+")
    .replace(/⇧\s?/g, "Shift+");
}

import { beforeEach, describe, expect, test } from "vitest";
import { blank, library, sanitize, type City } from "@/game/data";
import { isItem } from "@/game/items";
import { natureLabel, natureMultiplier } from "@/game/natures";
import { reindex } from "@/game/scripts";

describe("imported people and spawn", () => {
  test("broken people are dropped and trainers always have a team", () => {
    const raw = blank({ width: 10, height: 8 }) as unknown as Record<string, unknown>;
    raw.npcs = [null, "x", { x: 20, y: 1 }, { x: 2, y: 3, role: "trainer", trainer: { gym: false } }, { x: 1, y: 1, name: "Sign" }];
    raw.spawn = { x: 99, y: "a" };
    const city = sanitize(raw as Partial<City>);
    expect(city.npcs).toHaveLength(2);
    expect(city.npcs[0].trainer?.team).toEqual([]);
    expect(city.npcs[1]).toMatchObject({ x: 1, y: 1, name: "Sign", dir: "down", role: "talk", sprite: "", dialogue: "", wander: false });
    expect(city.spawn).toEqual({ x: 5, y: 4 });
  });

  test("a valid spawn is kept", () => {
    const raw = blank({ width: 10, height: 8 });
    raw.spawn = { x: 9, y: 0 };
    expect(sanitize(raw).spawn).toEqual({ x: 9, y: 0 });
  });
});

describe("prototype keys", () => {
  test("are not items or natures", () => {
    expect(isItem("constructor")).toBe(false);
    expect(isItem("potion")).toBe(true);
    expect(natureLabel("constructor")).toBe("");
    expect(natureMultiplier("constructor", 1)).toBe(1);
  });
});

describe("removing someone", () => {
  test("their questions become narration and keep both answers", () => {
    const city = blank();
    city.triggers = [
      {
        id: "t",
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        name: "Ask",
        once: true,
        actions: [{ do: "ask", text: "Trade?", who: 0, yes: [{ do: "heal" }], no: [{ do: "say", text: "Oh well." }] }],
      },
    ];
    reindex(city, 0);
    expect(city.triggers[0].actions).toEqual([{ do: "ask", text: "Trade?", yes: [{ do: "heal" }], no: [{ do: "say", text: "Oh well." }] }]);
  });
});

describe("library", () => {
  beforeEach(() => localStorage.clear());

  test("cities saved under the old single key are kept and moved to their own keys", () => {
    const a = { ...blank({ name: "A" }), id: "a", updated: 1 };
    const b = { ...blank({ name: "B" }), id: "b", updated: 2 };
    localStorage.setItem("dreammist.library", JSON.stringify({ a, b }));
    expect(library.list().map(({ id }) => id)).toEqual(["b", "a"]);
    expect(localStorage.getItem("dreammist.library")).toBeNull();
    expect(localStorage.getItem("dreammist.city.a")).not.toBeNull();
    library.save({ ...a, name: "A2" } as City);
    library.remove("b");
    expect(library.list().map(({ name }) => name)).toEqual(["A2"]);
  });
});

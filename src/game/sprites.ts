//Imports
import * as PIXI from "pixi.js";

/** Custom sprite uploaded to a city (a walking sheet for people, a single image for Pokémon) */
export type Sprite = {
  id: string;
  name: string;
  url: string;
  kind: "person" | "pokemon";
  /** Layout of a person sheet */
  layout?: keyof typeof layouts;
  /** Size of one frame in pixels */
  w: number;
  h: number;
};

/** Directions of a walking sheet */
type Direction = "down" | "up" | "left" | "right";

/**
 * Person sheet layouts: direction of each row and, for each direction, the columns used
 * as the standing frame and the two walking frames (the order the game expects).
 */
export const layouts = {
  dreammist: { label: "DreamMist (3 × 4)", columns: 3, rows: ["down", "up", "left", "right"] as Direction[], frames: [0, 1, 2] },
  rpgvx: { label: "RPG Maker VX / MV (3 × 4)", columns: 3, rows: ["down", "left", "right", "up"] as Direction[], frames: [1, 0, 2] },
  rpgxp: { label: "RPG Maker XP (4 × 4)", columns: 4, rows: ["down", "left", "right", "up"] as Direction[], frames: [0, 1, 3] },
};

/** Texture name of a custom sprite (people use it as their `sprite`) */
export function key(id: string) {
  return `custom:${id}`;
}

/** Map scale of loaded custom sprites, by texture name */
const scales = new Map<string, number>();

/** Image urls of loaded custom Pokémon, by sprite id */
const images = new Map<string, string>();

/** Texture names registered by the last load */
const registered = new Set<string>();

/** Sliced custom sprite: its image on the GPU, its textures by name, and how it is drawn */
type Loaded = { url: string; kind: Sprite["kind"]; layout?: Sprite["layout"]; base: PIXI.BaseTexture; textures: Map<string, PIXI.Texture>; scale: number };

/** Sprites of the last load, by sprite id */
const loaded = new Map<string, Loaded>();

/** Sprites replaced by the last load, destroyed by the next one (the map was rebuilt since, so nothing draws them anymore) */
let retired = [] as Loaded[];

/** Number of the latest load (an older load that ends after it is dropped) */
let generation = 0;

/** Load an image */
export function image(url: string) {
  return new Promise<HTMLImageElement>((solve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => solve(img);
    img.onerror = () => reject(new Error("could not load the sprite image"));
    img.src = url;
  });
}

/** Frame size of a sheet in a layout (null when the image doesn't split evenly) */
export function frameOf(img: { width: number; height: number }, layout: keyof typeof layouts) {
  const { columns, rows } = layouts[layout];
  const w = img.width / columns,
    h = img.height / rows.length;
  return Number.isInteger(w) && Number.isInteger(h) ? { w, h } : null;
}

/** Slice one sprite into its textures (not registered yet) */
async function slice(sprite: Sprite): Promise<Loaded> {
  const img = await image(sprite.url);
  const base = PIXI.BaseTexture.from(img, { scaleMode: PIXI.SCALE_MODES.NEAREST });
  const name = key(sprite.id);
  const textures = new Map<string, PIXI.Texture>();
  const { url, kind, layout: sheet } = sprite;
  if (kind === "pokemon") {
    textures.set(name, new PIXI.Texture(base));
    //Fits within about two tiles on the map
    return { url, kind, base, textures, scale: Math.min(1, 32 / Math.max(img.width, img.height)) };
  }
  const layout = layouts[sheet ?? "dreammist"];
  const frame = frameOf(img, sheet ?? "dreammist") ?? { w: Math.floor(img.width / layout.columns), h: Math.floor(img.height / layout.rows.length) };
  layout.rows.forEach((dir, row) => {
    layout.frames.forEach((column, index) => {
      textures.set(`${name}_${dir}_${index}`, new PIXI.Texture(base, new PIXI.Rectangle(column * frame.w, row * frame.h, frame.w, frame.h)));
    });
  });
  //Frames are drawn one tile wide on the map
  return { url, kind, layout: sheet, base, textures, scale: 16 / frame.w };
}

/** Free a sliced sprite from the caches and the GPU */
function dispose(sprite: Loaded) {
  if (sprite.base.destroyed) {
    return;
  }
  sprite.textures.forEach((texture) => texture.destroy());
  sprite.base.destroy();
}

/** Register the textures of one sliced sprite */
function register(id: string, sprite: Loaded) {
  for (const [name, texture] of sprite.textures) {
    PIXI.Texture.removeFromCache(name);
    PIXI.Texture.addToCache(texture, name);
    registered.add(name);
  }
  scales.set(key(id), sprite.scale);
  if (sprite.kind === "pokemon") {
    images.set(id, sprite.url);
  }
}

/** Load (or reload) the custom sprites of a city (sprites that didn't change keep their textures) */
export async function load(sprites: Sprite[] = []) {
  const token = ++generation;
  const next = new Map<string, Loaded>();
  const fresh = [] as Loaded[];
  await Promise.all(
    sprites
      .filter(({ url }) => url)
      .map(async (sprite) => {
        const current = loaded.get(sprite.id);
        if (current && current.url === sprite.url && current.kind === sprite.kind && current.layout === sprite.layout) {
          next.set(sprite.id, current);
          return;
        }
        const sliced = await slice(sprite).catch(() => null);
        if (sliced) {
          fresh.push(sliced);
          next.set(sprite.id, sliced);
        }
      }),
  );
  //A newer load started meanwhile: it wins, drop what this one made
  if (token !== generation) {
    fresh.forEach(dispose);
    return;
  }
  retired.forEach(dispose);
  const kept = new Set(next.values());
  retired = [...loaded.values()].filter((sprite) => !kept.has(sprite));
  for (const name of registered) {
    PIXI.Texture.removeFromCache(name);
  }
  registered.clear();
  scales.clear();
  images.clear();
  loaded.clear();
  for (const [id, sprite] of next) {
    loaded.set(id, sprite);
    register(id, sprite);
  }
}

/** Map scale of a person or Pokémon texture (1 for built-in sprites) */
export function scaleOf(name: string) {
  return scales.get(name) ?? 1;
}

/** Overworld look of a custom Pokémon (null when not loaded) */
export function creatureLook(id?: string) {
  const name = id ? key(id) : "";
  return name && name in PIXI.utils.TextureCache ? { texture: PIXI.Texture.from(name), scale: scaleOf(name) } : null;
}

/** Image url of a custom Pokémon (battles and previews) */
export function creatureImage(id?: string) {
  return id ? (images.get(id) ?? "") : "";
}

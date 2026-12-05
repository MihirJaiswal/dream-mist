import { ExploreGallery } from "@/components/site/explore-gallery";
import { newestGames } from "@/lib/games";
import { pageMetadata } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "Explore games",
  description: "Play, like and fork Pokémon games other people made with DreamMist, free in your browser.",
  path: "/explore",
});

/** Explore page: prerendered with the newest games as plain links (for search engines and the first paint), then the browser loads them all */
export default async function Explore() {
  return <ExploreGallery initial={await newestGames()} />;
}

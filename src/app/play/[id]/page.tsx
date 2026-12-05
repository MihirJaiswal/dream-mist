import { EditorLoader } from "@/components/editor/loader";
import { gameCard } from "@/lib/games";
import type { Metadata } from "next";

type Props = { params: Promise<{ id: string }> };

/** Rendered on first visit and reused for a minute per data center, like the game page (see app/(site)/g/[id]/page.tsx) */
export const revalidate = 120;

/** No play pages at build time */
export async function generateStaticParams() {
  return [];
}

/** The tab shows the game's name; search engines list its game page (/g/{id}) instead */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  //The game itself says when it can't be found or reached
  const card = await gameCard(id).catch(() => null);
  return {
    title: card ? `Play ${card.name}` : "Play",
    alternates: { canonical: `/g/${id}` },
    robots: { index: false, follow: true },
  };
}

/** A game on its own, without the editor's tools (the game reads its id from the address) */
export default function PlayPage() {
  return <EditorLoader />;
}

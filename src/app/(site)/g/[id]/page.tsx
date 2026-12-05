import { Badge } from "@/components/site/badge";
import { GameActions } from "@/components/site/game-actions";
import { gameCard } from "@/lib/games";
import { siteName, siteUrl } from "@/lib/site";
import { GitFork, Play } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

/**
 * Rendered on a game's first visit, then kept (ISR). Only the build's pages are in the static assets cache, so open-next.config.ts puts
 * Cloudflare's Cache API in front of it: a rendered game page is reused for a minute in each data center instead of rendering on every
 * request (Cloudflare doesn't cache a Worker's responses from their Cache-Control header). 120s outlasts that minute, so an entry is
 * never served stale (which would need a revalidation queue): play and like counts are at most about a minute old
 */
export const revalidate = 120;

/** No game pages at build time: each is rendered when first visited */
export async function generateStaticParams() {
  return [];
}

/** Its name, description and map picture, for search results and link previews in chats */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const city = await gameCard(id);
  if (!city) {
    return { title: "Game not found", robots: { index: false } };
  }
  const title = `${city.name} by ${city.owner}`;
  const description = city.description || `A Pokémon game made with ${siteName}: play ${city.name} free in your browser, or fork it to build your own version.`;
  //Games without a map picture preview with the site's picture instead of a bare text card
  const images = [
    city.thumb
      ? { url: city.thumb, alt: `Map of ${city.name}` }
      : { url: "/opengraph-image", width: 1200, height: 630, alt: `${city.name}, a game made with ${siteName}` },
  ];
  return {
    title,
    description,
    alternates: { canonical: `/g/${id}` },
    //Only games shared on Explore are listed in search; unpublished ones still preview in chats
    robots: { index: Boolean(city.published), follow: true },
    openGraph: { type: "website", siteName, locale: "en_US", url: `/g/${id}`, title: `${title} | ${siteName}`, description, images },
    twitter: { card: "summary_large_image", title: `${title} | ${siteName}`, description, images },
  };
}

/** A game's page: its map, who made it, what's in it, and buttons to play or fork it */
export default async function GamePage({ params }: Props) {
  const { id } = await params;
  const city = await gameCard(id);
  if (!city) {
    notFound();
  }
  const facts = [
    `${city.width}×${city.height} map`,
    city.interiors ? `${city.interiors} interior${city.interiors > 1 ? "s" : ""}` : "",
    city.story ? `${city.story}-step story` : "",
  ].filter(Boolean);
  const game = {
    "@type": "VideoGame",
    "@id": `${siteUrl}/g/${city.id}#game`,
    name: city.name,
    url: `${siteUrl}/g/${city.id}`,
    description: city.description || undefined,
    image: city.thumb || `${siteUrl}/opengraph-image`,
    author: { "@type": "Person", name: city.owner },
    gamePlatform: "Web browser",
    playMode: "SinglePlayer",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    ...(city.publishedAt ? { datePublished: new Date(city.publishedAt).toISOString() } : {}),
    ...(city.updated ? { dateModified: new Date(city.updated).toISOString() } : {}),
    ...(city.forkOf ? { isBasedOn: { "@type": "VideoGame", name: city.forkOf.name, url: `${siteUrl}/g/${city.forkOf.id}` } } : {}),
    interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/PlayAction", userInteractionCount: city.plays },
  };
  //Breadcrumbs for search results: DreamMist, Explore, then the game
  const crumbs = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: siteName, item: siteUrl },
      { name: "Explore", item: `${siteUrl}/explore` },
      { name: city.name, item: `${siteUrl}/g/${city.id}` },
    ].map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
  };
  const structured = { "@context": "https://schema.org", "@graph": [game, crumbs] };
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 md:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      <nav className="font-game text-[14px] text-haze">
        <Link href="/explore" className="inline-block py-0.5 hover:text-white">
          Explore
        </Link>{" "}
        / <span className="text-lilac">{city.name}</span>
      </nav>
      <div className="mt-6 grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-start">
        <a
          href={`/play/${city.id}`}
          className="group stepped block bg-ridge p-[3px] transition-colors duration-150 ease-[steps(2)] hover:bg-wisteria"
          title={`Play ${city.name}`}
        >
          <div className="stepped relative aspect-[16/10] overflow-hidden bg-abyss">
            {city.thumb ? (
              <img src={city.thumb} alt={`Map of ${city.name}`} width={960} height={600} className="flyover pixelated h-full w-full object-cover" />
            ) : (
              <div className="pixelated grid h-full w-full place-items-center bg-[url(/site/loaderbg.png)] bg-cover bg-center">
                <img src="/site/dreammist.png" alt="" width={64} height={64} className="pixelated" />
              </div>
            )}
            <span className="absolute inset-0 grid place-items-center bg-black/0 transition-colors duration-150 ease-[steps(2)] group-hover:bg-black/30">
              <span className="inline-flex h-12 items-center gap-2 bg-candy px-5 font-pixel text-[13px] uppercase tracking-wide text-candy-ink opacity-0 transition-opacity duration-150 ease-[steps(2)] group-hover:opacity-100">
                <Play weight="fill" size={14} /> Play
              </span>
            </span>
          </div>
        </a>
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <h1 className="font-pixel text-[28px] leading-[1.15] text-white sm:text-[36px]">{city.name}</h1>
            <p className="mt-2 font-game text-[16px] text-haze">by {city.owner}</p>
          </div>
          {city.description ? <p className="max-w-[60ch] font-game text-[17px] leading-relaxed text-lilac">{city.description}</p> : null}
          {city.forkOf ? (
            <Link href={`/g/${city.forkOf.id}`} className="inline-flex items-center gap-1.5 font-game text-[14px] text-haze hover:text-white">
              <GitFork size={13} /> Forked from {city.forkOf.name} by {city.forkOf.owner}
            </Link>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            {facts.map((fact) => (
              <Badge key={fact}>{fact}</Badge>
            ))}
            <Badge>
              {city.plays.toLocaleString("en-US")} play{city.plays === 1 ? "" : "s"}
            </Badge>
            <Badge>
              {city.forks.toLocaleString("en-US")} fork{city.forks === 1 ? "" : "s"}
            </Badge>
          </div>
          <div className="mt-2">
            <GameActions city={city} />
          </div>
        </div>
      </div>
    </div>
  );
}

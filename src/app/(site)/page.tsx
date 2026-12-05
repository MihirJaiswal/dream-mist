import { HomeSwitch } from "@/components/site/home";
import { BattleDesigner } from "@/components/site/landing/battle-designer";
import { BattleStage } from "@/components/site/landing/battle-stage";
import { Features } from "@/components/site/landing/features";
import { GameFeel } from "@/components/site/landing/game-feel";
import { Hero } from "@/components/site/landing/hero";
import { HowItWorks } from "@/components/site/landing/how-it-works";
import { LatestTowns } from "@/components/site/landing/latest-towns";
import { PauseOffscreen } from "@/components/site/landing/pause-offscreen";
import { PressStart } from "@/components/site/landing/press-start";
import { StoryScrolls } from "@/components/site/landing/story-scrolls";
import { TownsStrip } from "@/components/site/landing/towns-strip";
import { Heading } from "@/components/site/landing/sprite";
import { pageMetadata, siteDescription } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({ description: siteDescription, path: "/" });

/**
 * Home: the landing page for visitors, your games and cities once signed in (like Vercel's dashboard).
 * Prerendered once (reading cookies here would render it on the Worker for every visit); the browser picks which to show
 */
export default function Home() {
  return (
    <HomeSwitch>
      <Landing />
    </HomeSwitch>
  );
}

/**
 * What visitors see: a centered night-sky poster with the newest real town, real towns right under it as proof, the three steps
 * played out on a GBA screen, then the showcases
 * with varied framing (a full-bleed battle, a framed designer, a split game-feel grid, the story scrolls) and a title-screen ending.
 * overflow-x-clip (not hidden) so the game feel's sticky heading still sticks
 */
function Landing() {
  return (
    <div className="night overflow-x-clip" data-landing>
      <PauseOffscreen />
      <LatestTowns>
        <Hero />
        <TownsStrip />
        <HowItWorks />
        <BattleStage />
        <BattleDesigner />
        <GameFeel />
        <section className="px-4 py-24">
          <Heading sign="Lab notes · Story" lead="A main story, side quests and rivals, written without code.">
            Write the story they live
          </Heading>
          <div className="mt-14">
            <StoryScrolls />
          </div>
        </section>
        <Features />
        <PressStart />
      </LatestTowns>
    </div>
  );
}

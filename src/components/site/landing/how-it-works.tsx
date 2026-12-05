import { edit } from "@/lib/api";
import { PixelButton } from "./pixel";
import { Heading } from "./sprite";
import { StepsDemo } from "./steps-demo";

/** How it works: the three steps, played out on a GBA screen beside a menu of them */
export function HowItWorks() {
  return (
    <section className="relative mx-auto max-w-7xl px-4 py-24 md:px-6">
      <Heading sign="Route 101 · How it works" lead="Three steps from an empty field to a game your friends can play.">
        From blank map to adventure
      </Heading>
      <div className="mt-14">
        <StepsDemo />
      </div>
      <div className="mt-12 text-center">
        <PixelButton href={edit()}>Start step one</PixelButton>
      </div>
    </section>
  );
}

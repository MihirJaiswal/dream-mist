import { PixelButton } from "./pixel";
import { Heading } from "./sprite";

/** Real numbers from the game data */
const stats = [
  { value: "1,025", label: "Pokémon" },
  { value: "6,328", label: "Hoenn tiles" },
  { value: "60", label: "Real towns and routes" },
  { value: "40", label: "Maps in one game" },
];

/** Build with AI: hand the agent guide to an AI, import the game file it writes */
function BuildWithAi() {
  return (
    <article className="grid border-4 border-ink bg-plum shadow-panel">
      <div className="flex flex-col justify-center p-6 sm:p-8">
        <h3 className="text-balance font-pixel text-[20px] leading-snug text-white">Hand it to your agent</h3>
        <p className="mt-3 max-w-[48ch] font-game text-[15px] leading-relaxed text-lilac">
          A DreamMist game is one plain file. Hand our agent guide to Claude, ChatGPT or any coding agent, tell it the game you dream of, and import the town it
          writes: maps, people, a story and its Professor. Then polish it in the editor.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <PixelButton href="/docs/agents" small>
            How it works
          </PixelButton>
          <PixelButton href="/agents.md" tone="lilac" small>
            The agent guide
          </PixelButton>
        </div>
      </div>
      {/* A peek at the file an agent writes */}
      <div
        className="m-3 mt-0 flex flex-col justify-center overflow-x-auto border-4 border-ink bg-[#0e0820] p-4 font-mono text-[12px] leading-relaxed text-lilac sm:text-[13px]"
        aria-hidden="true"
      >
        <p className="text-haze">{"// mistwood.city.json"}</p>
        <p>
          {"{ "}
          <span className="text-candy">&quot;name&quot;</span>: <span className="text-[#5ee07a]">&quot;Mistwood Town&quot;</span>,
        </p>
        <p className="pl-4">
          <span className="text-candy">&quot;intro&quot;</span>: {"{ "}
          <span className="text-candy">&quot;speech&quot;</span>: <span className="text-[#5ee07a]">&quot;Welcome to the misty north!&quot;</span>
          {" },"}
        </p>
        <p className="pl-4">
          <span className="text-candy">&quot;story&quot;</span>: [{"{ "}
          <span className="text-candy">&quot;name&quot;</span>: <span className="text-[#5ee07a]">&quot;Get your first Pokémon&quot;</span>
          {" }, …],"}
        </p>
        <p className="pl-4">
          <span className="text-candy">&quot;npcs&quot;</span>: [{"{ "}
          <span className="text-candy">&quot;name&quot;</span>: <span className="text-[#5ee07a]">&quot;Professor Elm&quot;</span>,{" "}
          <span className="text-candy">&quot;script&quot;</span>: …{" }"}],
        </p>
        <p>{"  …"}</p>
        <p>{"}"}</p>
      </div>
    </article>
  );
}

/** The other ways in: an AI agent that writes the game file, and the numbers behind the game data, side by side */
export function Features() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 md:px-6">
      <Heading sign="Lab · Extras" align="left" lead="No code needed. But if you like to tinker, the whole game is one plain file.">
        Or let an AI build it
      </Heading>
      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <BuildWithAi />
        {/* The numbers read out like a page of the Pokédex: a framed window, each fact on its own dotted row */}
        <div className="stepped bg-ridge p-[3px] lg:mt-10">
          <div className="stepped bg-abyss px-5 pb-4 pt-3 sm:px-7">
            <p className="flex items-center justify-between border-b-[3px] border-ridge pb-2 font-pixel text-[11px] uppercase tracking-[0.12em] text-haze">
              <span>DreamMist data</span>
              <span aria-hidden="true">▶</span>
            </p>
            <dl>
              {stats.map(({ value, label }) => (
                <div key={label} className="flex items-baseline gap-3 border-b-2 border-dotted border-ridge py-3 last:border-b-0">
                  <dt className="font-game text-[15px] text-lilac">{label}</dt>
                  <span className="min-w-4 flex-1" aria-hidden="true" />
                  <dd className="font-game text-[28px] leading-none text-white tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

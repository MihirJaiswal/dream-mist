import { Ledge } from "@/components/site/landing/pixel";
import { edit } from "@/lib/api";
import Link from "next/link";

/** Footer link columns */
const columns = [
  {
    title: "Play",
    links: [
      { href: "/explore", label: "Explore games" },
      { href: edit(), label: "Open the editor" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/docs/first-game", label: "Your first game" },
      { href: "/docs", label: "Docs" },
      { href: "/docs/shortcuts", label: "Keyboard shortcuts" },
    ],
  },
];

/** Mihir's other sites */
const sisters = [
  { href: "https://nyxui.com", label: "Nyx UI" },
  { href: "https://nyxstudio.design", label: "NYX Studio" },
];

/** Site footer: the ground the night sky ends on */
export function SiteFooter() {
  return (
    <footer className="site night">
      <Ledge />
      <div className="bg-abyss">
        <div className="grid gap-10 px-4 py-12 md:grid-cols-[2fr_1fr_1fr] md:px-8">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img src="/site/dreammist.png" alt="" width={28} height={28} className="pixelated" />
              <span className="font-pixel text-[20px] text-candy [text-shadow:2px_2px_0_#4a1640]">DreamMist</span>
            </Link>
            <p className="mt-3 max-w-[36ch] font-game text-[15px] leading-relaxed text-lilac">
              A fan-made Pokémon game maker for friends. Make a game, then let them play it.
            </p>
          </div>
          {columns.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <p className="font-pixel text-[12px] uppercase tracking-wide text-white">{title}</p>
              <ul className="mt-4 grid gap-2.5">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    {href.startsWith("/editor") ? (
                      <a href={href} className="inline-block py-0.5 font-game text-[15px] text-lilac hover:text-candy">
                        {label}
                      </a>
                    ) : (
                      <Link href={href} className="inline-block py-0.5 font-game text-[15px] text-lilac hover:text-candy">
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-t-[3px] border-dashed border-seam px-4 py-5 font-game text-[15px] text-lilac md:px-8">
          <p>
            Made by{" "}
            <a href="https://mihirjaiswal.com" target="_blank" rel="noopener" className="text-white hover:text-candy">
              Mihir Jaiswal
            </a>
          </p>
          <p>
            <span className="font-pixel text-[11px] uppercase tracking-[0.08em] text-haze">Also by Mihir</span>
            {sisters.map(({ href, label }) => (
              <a key={href} href={href} target="_blank" rel="noopener" className="ml-4 inline-block py-0.5 hover:text-candy">
                {label}
              </a>
            ))}
          </p>
        </div>
        <div className="border-t-[3px] border-dashed border-seam">
          <p className="px-4 py-6 font-game text-[13px] text-haze md:px-8">
            Pokémon and its assets belong to Nintendo, Game Freak and The Pokémon Company. This is a non-commercial fan project.{" "}
            <a href="https://github.com/MihirJaiswal/dream-mist" className="underline underline-offset-2 hover:text-candy">
              Source code
            </a>{" "}
            under the GNU AGPL v3.
          </p>
        </div>
      </div>
    </footer>
  );
}

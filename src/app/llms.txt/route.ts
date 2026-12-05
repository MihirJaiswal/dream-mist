import { siteDescription, siteName, siteUrl } from "@/lib/site";
import { source } from "@/lib/source";

/** Built once at deploy, like the docs it lists */
export const dynamic = "force-static";

/** /llms.txt (llmstxt.org): what DreamMist is and where its docs are, for AI assistants and search */
export function GET() {
  const docs = source
    .getPages()
    .map(({ url, data }) => `- [${data.title}](${siteUrl}${url})${data.description ? `: ${data.description}` : ""}`)
    .join("\n");
  const text = `# ${siteName}

> ${siteDescription}

${siteName} is free and runs in the browser: build towns, routes and interiors with real Gen 3 tiles, add people, trainers, gyms, wild Pokémon and a story, then play it and share a link.

## Make a game with an AI agent

- [DreamMist game guide for AI agents](${siteUrl}/agents.md): the whole city file format and a builder script, to give to any coding agent

## Docs

${docs}

## Site

- [Explore games](${siteUrl}/explore): games other people made
- [Editor](${siteUrl}/editor): make your own game
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

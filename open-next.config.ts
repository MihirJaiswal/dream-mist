import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * Pages prerendered at build are served straight from the static assets instead of rendering on each request
 * (which blows the free plan's 10ms CPU limit). The assets can't be written to, so pages rendered on demand
 * (game pages, `revalidate` with an empty generateStaticParams) are kept for a minute in each data center's
 * Cache API ("short-lived"), which needs no extra Cloudflare resources. It only works on a custom domain
 * (workers.dev has no Cache API), where pages just render every time
 */
const readOnlyAssets: Parameters<typeof withRegionalCache>[0] = {
  name: staticAssetsIncrementalCache.name,
  get: staticAssetsIncrementalCache.get.bind(staticAssetsIncrementalCache),
  //The static assets cache logs an error for every write; the Cache API above keeps the page
  set: async () => {},
  delete: async () => {},
};

export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(readOnlyAssets, {
    mode: "short-lived",
    //The assets never change within a deployment (cache keys include the build id): no need to re-read them on hits
    shouldLazilyUpdateOnCacheHit: false,
  }),
  enableCacheInterception: true,
});

import { siteDescription, siteName, siteTitle } from "@/lib/site";
import type { MetadataRoute } from "next";

/** Web app manifest: the name, icons and colors browsers use when DreamMist is installed or pinned */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteTitle,
    short_name: siteName,
    description: siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#140b2a",
    theme_color: "#140b2a",
    categories: ["games", "entertainment"],
    icons: [
      { src: "/site/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/site/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/site/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

import { LoginHost } from "@/components/login";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Toaster } from "@/components/ui/sonner";
import type { ReactNode } from "react";

/**
 * Before the static home page paints: with a session cookie, hide the landing page until the signed-in home replaces it (HomeSwitch).
 * Here rather than on the page, so it only runs on a full page load
 */
const hideLanding = `if(/(?:^|;\\s*)sb-[^=]+-auth-token(?:\\.0)?=/.test(document.cookie))document.documentElement.dataset.home="signed-in"`;

/** Landing and Explore layout */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: hideLanding }} />
      <SiteHeader />
      <main className="site night">{children}</main>
      <SiteFooter />
      <Toaster position="bottom-right" closeButton />
      <LoginHost />
    </>
  );
}

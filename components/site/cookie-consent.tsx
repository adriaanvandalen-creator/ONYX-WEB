"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const NAME = "onyx.consent";
type Choice = "all" | "essential" | null;

/** The saved choice lives in a first-party cookie for 180 days. */
let current: Choice | undefined;
const subs = new Set<() => void>();
function read(): Choice {
  if (current === undefined) current = (document.cookie.match(/(?:^|; )onyx\.consent=(all|essential)/)?.[1] as Choice) ?? null;
  return current;
}
function save(v: Choice) {
  current = v;
  document.cookie = v ? `${NAME}=${v}; Max-Age=15552000; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}` : `${NAME}=; Max-Age=0; Path=/`;
  subs.forEach((s) => s());
}
const useConsent = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, read, () => "essential" as Choice);

/** Renders its children only after the visitor has accepted non-essential cookies. */
export function ConsentGate({ children }: { children: React.ReactNode }) {
  return useConsent() === "all" ? <>{children}</> : null;
}

/**
 * Only used when visit counting is switched on: without it there is nothing to
 * ask. It waits for the first scroll, so it never covers the opening screen.
 * Nothing is counted before the visitor answers.
 */
export function CookieConsent({ analytics }: { analytics: { src: string; domain: string } }) {
  const choice = useConsent();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const onScroll = () => { if (window.scrollY > window.innerHeight * 0.4) { setReady(true); window.removeEventListener("scroll", onScroll); } };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <>
      <ConsentGate><Script src={analytics.src} data-domain={analytics.domain} strategy="lazyOnload" /></ConsentGate>
      {ready && choice === null && (
        <section aria-label="Cookie choices" className="rise cut cut-solid fixed inset-x-4 bottom-4 z-header max-w-md p-5 !shadow-2xl sm:left-6 sm:right-auto">
          <p className="font-semibold text-text">Cookies</p>
          <p className="mt-1.5 leading-relaxed text-muted">We use a cookie to keep you signed in. With your permission we also count visits. <Link href="/cookies" className="text-text underline underline-offset-2">Cookie policy</Link></p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button size="sm" variant="outline" onClick={() => save("essential")}>Essential only</Button>
            <Button size="sm" variant="outline" onClick={() => save("all")}>Accept all</Button>
          </div>
        </section>
      )}
    </>
  );
}

export function CookieSettingsLink() {
  return <button type="button" onClick={() => save(null)} className="hover:text-text">Cookie settings</button>;
}

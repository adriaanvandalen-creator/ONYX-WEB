"use client";

import { ChevronDown, Link2, Check, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useMotion } from "@/components/motion/motion-provider";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import type { RuleData } from "@/lib/data/public";
import { cn, slugify } from "@/lib/utils";

type Category = RuleData["categories"][number];

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className="bg-gold/80 text-void">{p}</mark> : p))}</>;
}

export function RulesBrowser({ categories }: { categories: Category[] }) {
  const { scrollTo } = useMotion();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [spy, setSpy] = useState(categories[0]?.slug ?? "");
  const [copied, setCopied] = useState("");
  const q = query.trim();

  const groups = useMemo(() => categories.map((c, ci) => ({
    ...c,
    rules: c.rules.map((r, ri) => ({ ...r, number: `${ci + 1}.${ri + 1}`, anchor: `${c.slug}-${slugify(r.title)}` })).filter((r) => !q || `${r.title} ${r.body}`.toLowerCase().includes(q.toLowerCase())),
  })).filter((c) => c.rules.length), [categories, q]);
  const count = groups.reduce((n, c) => n + c.rules.length, 0);

  // A shared link opens its rule.
  useEffect(() => {
    const show = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      setOpen((s) => new Set(s).add(id));
      window.setTimeout(() => { const el = document.getElementById(id); if (el) scrollTo(el, { immediate: true }); }, 60);
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [scrollTo]);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setSpy(e.target.id)), { rootMargin: "-25% 0px -65% 0px" });
    groups.forEach((c) => { const el = document.getElementById(c.slug); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [groups]);

  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const copy = async (anchor: string) => {
    try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${anchor}`); } catch { return; }
    setCopied(anchor);
    window.setTimeout(() => setCopied(""), 1600);
  };

  return (
    <div className="container grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-10 py-12 lg:grid-cols-[260px_minmax(0,1fr)] lg:py-16">
      <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <label className="relative block">
          <span className="sr-only">Search the rules</span>
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the rules" className="pl-10" />
        </label>
        <p className="mt-2 min-h-6 text-sm text-muted" aria-live="polite">{q && `${count} ${count === 1 ? "rule" : "rules"} found`}</p>
        <nav aria-label="Rule categories" className="no-scrollbar -mx-5 mt-2 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:grid lg:gap-0 lg:px-0">
          {groups.map((c) => (
            <a key={c.id} href={`#${c.slug}`} aria-current={spy === c.slug ? "true" : undefined} className="relative shrink-0 whitespace-nowrap border-chrome-1/15 px-3 py-2 text-muted transition-colors duration-micro hover:text-text aria-[current]:text-text lg:whitespace-normal lg:border-l lg:py-2.5 lg:pl-5 lg:before:absolute lg:before:inset-y-0 lg:before:-left-px lg:before:w-0.5 lg:before:origin-top lg:before:scale-y-0 lg:before:bg-chrome-1 lg:before:transition-transform lg:before:duration-300 lg:aria-[current]:before:scale-y-100">{c.title}</a>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        {groups.length === 0 && <EmptyState title={`No rule mentions “${q}”`}>Try a shorter word, or ask staff in a ticket.</EmptyState>}
        {groups.map((c) => (
          <section key={c.id} id={c.slug} aria-labelledby={`${c.slug}-title`} className="scroll-mt-28 pb-14 last:pb-0">
            <h2 id={`${c.slug}-title`} className="text-[1.9rem] font-semibold leading-tight text-text">{c.title}</h2>
            {c.intro && <p className="mt-1.5 text-muted">{c.intro}</p>}
            <div className="mt-5 border-t">
              {c.rules.map((r) => {
                const shown = Boolean(q) || open.has(r.anchor);
                return (
                  <div key={r.id} id={r.anchor} className="scroll-mt-28 border-b">
                    <div className="flex items-start gap-1">
                      <h3 className="min-w-0 flex-1">
                        <button type="button" aria-expanded={shown} aria-controls={`${r.anchor}-body`} onClick={() => toggle(r.anchor)} className="flex w-full items-start gap-4 py-4 text-left text-[1.15rem] font-semibold text-text">
                          <span className="tabular w-9 shrink-0 font-medium text-muted">{r.number}</span>
                          <span className="min-w-0 flex-1"><Highlight text={r.title} query={q} /></span>
                          <ChevronDown aria-hidden className={cn("mt-1 h-5 w-5 shrink-0 text-muted transition-transform duration-300", shown && "rotate-180")} />
                        </button>
                      </h3>
                      <button type="button" onClick={() => void copy(r.anchor)} aria-label={`Copy a link to rule ${r.number}`} className="press mt-2.5 grid h-10 w-10 shrink-0 place-items-center text-muted hover:text-text">
                        {copied === r.anchor ? <Check className="pop-in h-4 w-4 text-success" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
                      </button>
                    </div>
                    {/* Kept in the page while closed, so browser search and search engines can read it. */}
                    <div id={`${r.anchor}-body`} className={cn("grid transition-[grid-template-rows,visibility] duration-300 ease-enter", shown ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]")}>
                      <div className="min-h-0 overflow-hidden"><p className="max-w-[68ch] whitespace-pre-line pb-5 pl-[3.25rem] pr-4 leading-relaxed text-text/85"><Highlight text={r.body} query={q} /></p></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">{copied && "Link copied"}</p>
    </div>
  );
}

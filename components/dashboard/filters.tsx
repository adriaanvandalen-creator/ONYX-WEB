"use client";

import { Download, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";

type Params = Record<string, string | undefined>;
interface Props { base: string; params: Params; filters: { key: string; label: string; type: "search" | "select" | "date"; options: [string, string][] }[]; csv?: string }

/** One row of filters above a list. Every choice lives in the address bar, so a filtered view can be shared. */
export function Filters({ base, params, filters, csv }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.q ?? "");
  const current = JSON.stringify(params);
  const query = useCallback((next: Params) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...(JSON.parse(current) as Params), page: undefined, ...next })) if (v) s.set(k, v);
    return s.toString();
  }, [current]);
  const go = useCallback((next: Params) => { const s = query(next); start(() => router.replace(s ? `${base}?${s}` : base, { scroll: false })); }, [base, query, router]);
  useEffect(() => {
    if (q.trim() === (params.q ?? "")) return;
    const t = window.setTimeout(() => go({ q: q.trim() }), 350);
    return () => window.clearTimeout(t);
  }, [q, params.q, go]);
  const active = filters.some((f) => params[f.key]);
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3" role="search">
      {filters.map((f) => (
        <Field key={f.key} label={f.label} className={f.type === "search" ? "min-w-[15rem] flex-1" : "min-w-[9.5rem]"}>
          {f.type === "search" ? <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
            : f.type === "date" ? <Input type="date" value={params[f.key] ?? ""} onChange={(e) => go({ [f.key]: e.target.value })} />
            : <Select value={params[f.key] ?? ""} onChange={(e) => go({ [f.key]: e.target.value })}><option value="">All</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}
        </Field>
      ))}
      <div className="flex h-11 items-center gap-2">
        {active && <Button variant="ghost" onClick={() => { setQ(""); go(Object.fromEntries(filters.map((f) => [f.key, undefined]))); }}>Clear</Button>}
        {csv && <Button asChild variant="outline"><a href={`${csv}?${query({})}`} download><Download className="h-4 w-4" aria-hidden />Download CSV</a></Button>}
        <span role="status" className="w-5">{pending && <><Loader2 className="h-5 w-5 animate-spin text-muted" aria-hidden /><span className="sr-only">Loading</span></>}</span>
      </div>
    </div>
  );
}

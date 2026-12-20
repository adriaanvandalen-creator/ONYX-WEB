"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/toggle";

interface Selection { ids: string[]; known: Set<string>; toggle: (id: string) => void; set: (ids: string[]) => void }
const Ctx = createContext<Selection>({ ids: [], known: new Set(), toggle: () => {}, set: () => {} });
export const useSelection = () => useContext(Ctx);

/** Holds which rows are ticked. `known` is every row that can be ticked on this page. */
export function SelectionProvider({ rows, children }: { rows: string[]; children: ReactNode }) {
  const [picked, setPicked] = useState<string[]>([]);
  const key = rows.join();
  const value = useMemo(() => {
    const known = new Set(key ? key.split(",") : []);
    // A row that left the page (already handled, filtered out) stops counting.
    return { ids: picked.filter((i) => known.has(i)), known, toggle: (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])), set: setPicked };
  }, [picked, key]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function SelectRow({ id }: { id: string }) {
  const { ids, toggle } = useSelection();
  return <Checkbox aria-label="Select this row" checked={ids.includes(id)} onCheckedChange={() => toggle(id)} />;
}
export function SelectAll() {
  const { ids, known, set } = useSelection();
  if (!known.size) return null;
  return <Checkbox aria-label="Select every row on this page" checked={ids.length === known.size} onCheckedChange={(v) => set(v ? [...known] : [])} />;
}

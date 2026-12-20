import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PAGE_SIZES, TABLES, loadPage, type Params, type RowOf, type Table, type TableKey } from "@/lib/dashboard/tables";
import { cn } from "@/lib/utils";
import { Filters } from "./filters";
import { SelectAll, SelectRow, SelectionProvider } from "./select";

interface Props<K extends TableKey> {
  table: K; base: string; sp: Params;
  cells?: Partial<Record<string, (row: RowOf<K>) => ReactNode>>;
  actions?: (row: RowOf<K>) => ReactNode;
  /** Adds a tick box to rows that pass. `bulk` is shown once something is ticked. */
  selectable?: (row: RowOf<K>) => boolean;
  bulk?: ReactNode;
  hide?: string[]; extra?: object; empty: ReactNode; csv?: boolean;
}

/** Server-rendered list with sorting, filters, pages and CSV export. Columns come from lib/dashboard/tables. */
export async function DataTable<K extends TableKey>({ table, base, sp, cells = {}, actions, selectable, bulk, hide = [], extra, empty, csv = true }: Props<K>) {
  const p = await loadPage(table, sp, extra);
  const columns = (TABLES[table] as unknown as Table<RowOf<K>>).columns.filter((c) => !hide.includes(c.key));
  const href = (next: Params) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...p.params, page: undefined, ...next })) if (v) s.set(k, v);
    return `${base}?${s}`;
  };
  const filtered = p.filters.some((f) => p.params[f.key]);
  const first = (p.page - 1) * p.size + 1;
  const body = (
    <>
      <Filters base={base} params={p.params} filters={p.filters.map(({ key, label, type, options }) => ({ key, label, type, options }))} csv={csv ? `/api/dashboard/export/${table}` : undefined} />
      {bulk}
      {p.rows.length === 0 ? (
        <div className="border border-dashed border-chrome-1/20 px-6 py-12 text-muted">{filtered ? <>Nothing matches these filters. <Link href={base} className="text-link">Clear them</Link></> : empty}</div>
      ) : (
        <div className="relative overflow-x-auto border bg-black" role="region" aria-label="Results" tabIndex={0}>
          <table className="w-full min-w-[820px] text-left text-[0.97rem]">
            <thead>
              <tr>
                {selectable && <th scope="col" className="w-12 py-3 pl-4"><SelectAll /></th>}
                {columns.map((c) => {
                  const on = p.sortKey === c.key, Arrow = on ? (p.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
                  return (
                    <th key={c.key} scope="col" aria-sort={on ? (p.dir === "asc" ? "ascending" : "descending") : undefined} className={cn("whitespace-nowrap px-4 py-3 text-sm font-medium text-muted", c.right && "text-right")}>
                      {c.sort ? <Link href={href({ sort: `${c.key}.${on && p.dir === "asc" ? "desc" : "asc"}` })} scroll={false} className={cn("inline-flex items-center gap-1.5 hover:text-text", on && "text-text")}>{c.label}<Arrow className={cn("h-3.5 w-3.5", !on && "opacity-40")} aria-hidden /></Link> : c.label}
                    </th>
                  );
                })}
                {actions && <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {p.rows.map((r) => (
                <tr key={(r as { id: string }).id} className="border-t transition-colors duration-micro hover:bg-chrome-1/[0.03] has-[[data-state=checked]]:bg-violet/10">
                  {selectable && <td className="py-3 pl-4">{selectable(r) && <SelectRow id={(r as { id: string }).id} />}</td>}
                  {columns.map((c) => <td key={c.key} className={cn("px-4 py-3 align-middle", c.right && "tabular whitespace-nowrap text-right")}>{cells[c.key] ? cells[c.key]!(r) : String(c.csv(r) ?? "")}</td>)}
                  {actions && <td className="px-4 py-2.5"><div className="flex items-center justify-end gap-2">{actions(r)}</div></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {p.total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-[0.95rem] text-muted">
          <p className="tabular">{first} to {first + p.rows.length - 1} of {p.total}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {p.total > PAGE_SIZES[0] && <p className="tabular flex gap-3">Rows {PAGE_SIZES.map((n) => <Link key={n} href={href({ size: String(n) })} scroll={false} aria-current={n === p.size ? "true" : undefined} className="hover:text-text aria-[current]:font-semibold aria-[current]:text-text">{n}</Link>)}</p>}
            {p.pages > 1 && (
              <nav aria-label="Pages" className="flex items-center gap-4">
                {p.page > 1 ? <Link href={href({ page: String(p.page - 1) })} className="text-link">Previous</Link> : <span className="opacity-40">Previous</span>}
                <span className="tabular text-text">{p.page} of {p.pages}</span>
                {p.page < p.pages ? <Link href={href({ page: String(p.page + 1) })} className="text-link">Next</Link> : <span className="opacity-40">Next</span>}
              </nav>
            )}
          </div>
        </div>
      )}
    </>
  );
  return selectable ? <SelectionProvider rows={p.rows.filter(selectable).map((r) => (r as { id: string }).id)}>{body}</SelectionProvider> : body;
}

import { DataTable } from "@/components/dashboard/data-table";
import { DetailDrawer } from "@/components/dashboard/forms";
import { PageHead } from "@/components/dashboard/ui";
import type { Params, RowOf } from "@/lib/dashboard/tables";
import { formatDateTime } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Audit log" };
const words = (s: string) => { const t = s.replace(/[._]/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
const show = (v: unknown) => { const s = v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v, null, 1); return s.length > 1200 ? `${s.slice(0, 1200)}...` : s; };
const QUIET = new Set(["updatedAt", "createdAt"]);

function Diff({ log }: { log: RowOf<"audit"> }) {
  const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const a = isObject(log.before) ? log.before : log.before === null ? {} : { value: log.before }, b = isObject(log.after) ? log.after : log.after === null ? {} : { value: log.after };
  // With only one side there is nothing to compare, so every stored value is listed.
  const both = log.before !== null && log.after !== null;
  const keys = [...new Set([...Object.keys(b), ...(both ? [] : Object.keys(a))])].filter((k) => !QUIET.has(k) && (!both || JSON.stringify(a[k]) !== JSON.stringify(b[k])));
  return (
    <div className="grid gap-6">
      <p className="text-muted">{log.actorName}, {formatDateTime(log.createdAt)}{log.ip && `, from ${log.ip}`}<br />{words(log.entity)} {log.entityId}</p>
      {keys.length === 0 ? <p>No values were stored with this entry.</p> : keys.map((k) => (
        <div key={k} className="min-w-0"><p className="mb-1.5 font-semibold">{words(k)}</p>
          <div className="grid gap-1.5">
            {log.before !== null && k in a && <p className="whitespace-pre-wrap break-words border-l-2 border-danger bg-danger/10 px-3 py-2 text-[0.95rem]"><span className="text-muted">Before: </span>{show(a[k]) || "Empty"}</p>}
            {log.after !== null && k in b && <p className="whitespace-pre-wrap break-words border-l-2 border-success bg-success/10 px-3 py-2 text-[0.95rem]"><span className="text-muted">After: </span>{show(b[k]) || "Empty"}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canViewAudit");
  return (
    <>
      <PageHead title="Audit log">Every change made by staff, players and the system. The database refuses to edit or remove entries.</PageHead>
      <DataTable
        table="audit" base="/dashboard/audit-log" sp={await searchParams} empty="Changes show up here."
        cells={{ date: (l) => <span className="whitespace-nowrap">{formatDateTime(l.createdAt)}</span>, action: (l) => <span className="font-medium">{words(l.action)}</span>, entity: (l) => <>{words(l.entity)}{l.entityId && <span className="block max-w-[16rem] truncate text-sm text-muted">{l.entityId}</span>}</>, ip: (l) => <span className="text-muted">{l.ip}</span> }}
        actions={(l) => <DetailDrawer button={{ label: "Details", size: "sm" }} title={words(l.action)}><Diff log={l} /></DetailDrawer>}
      />
    </>
  );
}

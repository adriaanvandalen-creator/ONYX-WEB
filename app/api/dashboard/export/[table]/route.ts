import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { TABLES, csvStream, type TableKey } from "@/lib/dashboard/tables";
import { AppError } from "@/lib/errors";
import { assertStaff } from "@/lib/session";

/** The list on screen, with the same filters and order, as a CSV file. */
export const GET = route({ auth: "staff", limit: { scope: "csv", max: 10, windowSeconds: 60 } }, async ({ req, params, user, ip }) => {
  if (!Object.hasOwn(TABLES, params.table)) throw new AppError("NOT_FOUND", "Not found.");
  const key = params.table as TableKey;
  await assertStaff(TABLES[key].permission);
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  await audit({ actor: user, action: "export.csv", entity: "Export", entityId: key, after: sp, ip });
  return new Response(csvStream(key, sp), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="onyx-${TABLES[key].file}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
});

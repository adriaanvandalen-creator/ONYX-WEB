import Link from "next/link";
import { DataTable } from "@/components/dashboard/data-table";
import { PageHead } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { userName, type Params } from "@/lib/dashboard/tables";
import { formatDateShort } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Players" };

export default async function PlayersPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canViewPlayers");
  return (
    <>
      <PageHead title="Players">Everyone who has signed in on the website.</PageHead>
      <DataTable
        table="players" base="/dashboard/players" sp={await searchParams} empty="Nobody has signed in yet."
        cells={{
          name: (u) => <span className="flex items-center gap-2.5"><span className="font-semibold">{userName(u)}</span>{u.role !== "PLAYER" && <Badge>{u.role.charAt(0) + u.role.slice(1).toLowerCase()}</Badge>}{u.bannedFromStore && <Badge tone="danger">Banned</Badge>}</span>,
          joined: (u) => formatDateShort(u.createdAt),
        }}
        actions={(u) => <Button asChild size="sm" variant="outline"><Link href={`/dashboard/players/${u.id}`}>Open</Link></Button>}
      />
    </>
  );
}

import { redirect } from "next/navigation";
import { AccessDrawer, RemoveAccess } from "@/components/dashboard/access";
import { PageHead, Person } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/badge";
import { userName } from "@/lib/dashboard/tables";
import { asList } from "@/lib/lists";
import { accessLabels } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireStaff, standardAccess } from "@/lib/session";

export const metadata = { title: "Staff access" };
const ROLE = { OWNER: "Owner", ADMIN: "Admin", MODERATOR: "Moderator", SUPPORT: "Support", PLAYER: "Player" };
const ORDER = ["OWNER", "ADMIN", "MODERATOR", "SUPPORT"];

type Entry = { role: keyof typeof ROLE; customAccess: boolean; accessKeys: unknown };
const Pages = ({ x, standard }: { x: Entry; standard: Record<string, string[]> }) => <p className="mt-1 max-w-[80ch] leading-relaxed text-text/80">{x.role === "OWNER" ? "Everything" : accessLabels(x.customAccess ? asList(x.accessKeys) : (standard[x.role] ?? [])).join(", ") || "Only the overview"}</p>;

export default async function TeamPage() {
  const { user: me } = await requireStaff();
  if (me.role !== "OWNER") redirect("/dashboard?denied=1");
  const [people, waiting, standard] = await Promise.all([
    prisma.user.findMany({ where: { role: { not: "PLAYER" }, anonymisedAt: null }, select: { id: true, name: true, discordTag: true, email: true, role: true, customAccess: true, accessKeys: true }, orderBy: { name: "asc" } }),
    prisma.staffInvite.findMany({ orderBy: { createdAt: "asc" } }), standardAccess(),
  ]);
  people.sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role));
  return (
    <>
      <PageHead title="Staff access" action={<AccessDrawer primary button="Add a staff member" title="Add a staff member" url="/api/dashboard/team" standard={standard} />}>Everybody who can open this dashboard, and the pages each of them sees.</PageHead>
      <ul className="border bg-black">
        {people.map((p) => {
          const name = userName(p), url = `/api/dashboard/team/${p.id}`;
          return (
            <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3 border-t px-5 py-4 first:border-t-0 sm:px-6">
              <div className="min-w-0 flex-1 basis-80"><p className="flex flex-wrap items-center gap-2.5"><Person user={p} /><Badge>{p.customAccess ? "Chosen pages" : ROLE[p.role]}</Badge>{p.discordTag && <span className="text-muted">{p.discordTag}</span>}</p><Pages x={p} standard={standard} /></div>
              {p.id === me.id ? <span className="text-muted">You</span> : <div className="flex flex-wrap gap-2"><AccessDrawer button="Change" title={`What ${name} may open`} url={url} method="PUT" access={{ role: p.role, customAccess: p.customAccess, accessKeys: asList(p.accessKeys) }} standard={standard} /><RemoveAccess name={name} url={url} /></div>}
            </li>
          );
        })}
      </ul>
      {waiting.length > 0 && (
        <section className="mt-9">
          <h2 className="text-lg font-semibold">Waiting for their first sign-in</h2>
          <p className="mb-4 mt-1 text-muted">Their access starts when they sign in on the website with Discord.</p>
          <ul className="border bg-black">
            {waiting.map((w) => {
              const name = w.label ?? w.discordId;
              return (
                <li key={w.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3 border-t px-5 py-4 first:border-t-0 sm:px-6">
                  <div className="min-w-0 flex-1 basis-80"><p className="flex flex-wrap items-center gap-2.5"><span className="font-medium">{name}</span><Badge>{w.customAccess ? "Chosen pages" : ROLE[w.role]}</Badge>{w.label && <span className="text-muted">{w.discordId}</span>}</p><Pages x={w} standard={standard} /></div>
                  <div className="flex flex-wrap gap-2"><AccessDrawer button="Change" title={`What ${name} may open`} url="/api/dashboard/team" access={{ role: w.role, customAccess: w.customAccess, accessKeys: asList(w.accessKeys) }} who={{ who: w.discordId, label: w.label ?? "" }} standard={standard} /><RemoveAccess name={name} url={`/api/dashboard/team/waiting/${w.id}`} /></div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

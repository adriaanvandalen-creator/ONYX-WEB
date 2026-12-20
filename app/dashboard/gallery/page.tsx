import Image from "next/image";
import { ContentList } from "@/components/dashboard/content-list";
import { DataTable } from "@/components/dashboard/data-table";
import { ActionButton, ActionDialog, EditDrawer, RemoveButton, type FieldDef } from "@/components/dashboard/forms";
import { LinkTabs, PageHead, Person } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import type { Params } from "@/lib/dashboard/tables";
import { formatDateShort, timeAgo } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";
import { GALLERY_CATEGORIES } from "@/lib/validation/public";

export const metadata = { title: "Gallery" };
const FIELDS: FieldDef[] = [{ name: "imageUrl", label: "Picture", type: "image", purpose: "gallery", required: true }, { name: "title", label: "Title", required: true }, { name: "category", label: "Category", type: "select", options: GALLERY_CATEGORIES.map((c) => [c, c]), half: true }, { name: "credit", label: "Credit (optional)", half: true, hint: "Who took it." }];
const api = "/api/dashboard/content/gallery";
const decline = (id: string, title: string) => <ActionDialog button={{ label: "Decline", size: "sm", variant: "danger" }} danger title={`Decline ${title}?`} description="The player gets your message." confirm="Decline" url={`/api/dashboard/gallery/${id}/review`} body={{ status: "REJECTED" }} fields={[{ name: "note", label: "Reason (optional)", type: "textarea", rows: 3 }]} values={{ note: "" }} done="Picture declined" />;
const approve = (id: string) => <ActionButton button={{ label: "Approve", size: "sm", variant: "primary" }} url={`/api/dashboard/gallery/${id}/review`} body={{ status: "APPROVED" }} done="Picture is on the website" />;

export default async function GalleryPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canManageGallery");
  const sp = await searchParams, base = "/dashboard/gallery";
  const waiting = await prisma.galleryItem.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 60, include: { submittedBy: { select: { id: true, name: true, discordTag: true, email: true } } } });
  const tab = sp.tab === "all" || sp.tab === "order" || sp.tab === "waiting" ? sp.tab : waiting.length ? "waiting" : "all";
  const shown = tab === "order" ? await prisma.galleryItem.findMany({ where: { status: "APPROVED" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take: 200 }) : [];
  return (
    <>
      <PageHead title="Gallery" action={<EditDrawer button={{ label: "Add a picture", variant: "primary" }} title="Add a picture" fields={FIELDS} values={{ imageUrl: null, title: "", category: "City Life", credit: "" }} url={api} done="Picture added" submit="Add picture" />}>Screenshots that players send in wait here until you approve them.</PageHead>
      <LinkTabs label="Gallery" current={tab} tabs={[{ key: "waiting", label: "Waiting", href: `${base}?tab=waiting`, count: waiting.length }, { key: "all", label: "All pictures", href: `${base}?tab=all` }, { key: "order", label: "Change the order", href: `${base}?tab=order` }]} />
      {tab === "waiting" && (waiting.length === 0 ? <p className="border border-dashed border-chrome-1/20 px-6 py-12 text-muted">Nothing is waiting.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {waiting.map((g) => (
            <li key={g.id} className="border bg-black">
              <a href={mediaUrl(g.imageUrl)} target="_blank" rel="noreferrer" className="relative block aspect-[3/2] bg-panel"><Image src={mediaUrl(g.imageUrl)} alt={g.title} fill sizes="(max-width: 640px) 100vw, 440px" className="object-cover" /></a>
              <div className="p-4"><p className="font-semibold">{g.title}</p><p className="mb-4 text-muted">{g.category}, {timeAgo(g.createdAt)}{g.submittedBy && <>, from <Person user={g.submittedBy} /></>}</p><div className="flex gap-2">{approve(g.id)}{decline(g.id, g.title)}</div></div>
            </li>
          ))}
        </ul>
      ))}
      {tab === "all" && (
        <DataTable
          table="gallery" base={base} sp={{ ...sp, tab: "all" }} hide={["order"]} empty="Add your first picture."
          cells={{ title: (g) => <span className="flex items-center gap-3.5"><Image src={mediaUrl(g.imageUrl)} alt="" width={84} height={56} className="h-14 w-[5.25rem] object-cover" /><span className="font-semibold">{g.title}</span></span>, status: (g) => <StatusBadge status={g.status} />, added: (g) => formatDateShort(g.createdAt) }}
          actions={(g) => (
            <>
              {g.status !== "APPROVED" ? approve(g.id) : <ActionButton button={{ label: "Take down", size: "sm", variant: "ghost" }} url={`/api/dashboard/gallery/${g.id}/review`} body={{ status: "REJECTED" }} done="Taken off the website" />}
              <EditDrawer button={{ label: "Edit", size: "sm" }} title={`Edit ${g.title}`} fields={FIELDS} url={`${api}/${g.id}`} method="PATCH" done="Picture saved" values={{ imageUrl: { ref: g.imageUrl, url: mediaUrl(g.imageUrl) }, title: g.title, category: g.category, credit: g.credit ?? "" }} />
              <RemoveButton url={`${api}/${g.id}`} what={g.title} done="Picture deleted" />
            </>
          )}
        />
      )}
      {tab === "order" && <ContentList grid url={api} noun="Picture" items={shown.map((g) => ({ id: g.id, title: g.title, note: g.category, image: mediaUrl(g.imageUrl) }))} empty="No pictures on the website yet." />}
    </>
  );
}

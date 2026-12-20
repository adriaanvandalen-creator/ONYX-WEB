import Link from "next/link";
import { ContentList } from "@/components/dashboard/content-list";
import { PageHead } from "@/components/dashboard/ui";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";

export const metadata = { title: "Staff page" };
const TIERS = { OWNER: "Owner", ADMIN: "Admin", MODERATOR: "Moderator", SUPPORT: "Support" };

export default async function StaffPage() {
  const { user } = await requireStaff("canManageContent");
  const staff = await prisma.staffMember.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHead title="Staff page">The cards visitors see on the staff page. They do not give anybody access. {user.role === "OWNER" ? <>To let somebody into this dashboard, use <Link href="/dashboard/team" className="text-link">Staff access</Link>.</> : "An owner decides who may open this dashboard."}</PageHead>
      <ContentList
        photo url="/api/dashboard/content/staff" noun="Staff card" addLabel="Add a card" defaults={{ name: "", roleTitle: "", tier: "SUPPORT", avatarUrl: null, discordTag: "", bio: "", visible: true }}
        fields={[
          { name: "name", label: "Name", required: true, half: true }, { name: "roleTitle", label: "Title", required: true, half: true, hint: "For example Owner and developer." },
          { name: "tier", label: "Group on the page", type: "select", options: Object.entries(TIERS), half: true }, { name: "discordTag", label: "Discord username (optional)", half: true },
          { name: "avatarUrl", label: "Portrait", type: "image", purpose: "staff", hint: "An upright photo works best. Without one, the card shows initials." }, { name: "bio", label: "A few words about them", type: "textarea", rows: 3 }, { name: "visible", label: "Show on the website", type: "switch" },
        ]}
        items={staff.map((s) => ({ id: s.id, title: s.name, note: `${s.roleTitle} (${TIERS[s.tier]})`, badge: s.visible ? undefined : "Hidden", image: mediaUrl(s.avatarUrl), values: { name: s.name, roleTitle: s.roleTitle, tier: s.tier, avatarUrl: s.avatarUrl ? { ref: s.avatarUrl, url: mediaUrl(s.avatarUrl) } : null, discordTag: s.discordTag ?? "", bio: s.bio, visible: s.visible } }))}
      />
    </>
  );
}

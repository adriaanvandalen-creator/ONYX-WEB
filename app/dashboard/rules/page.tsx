import { ContentList } from "@/components/dashboard/content-list";
import type { FieldDef } from "@/components/dashboard/forms";
import { PageHead } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { getSystemValue } from "@/lib/settings";

export const metadata = { title: "Rules" };

export default async function RulesPage() {
  await requireStaff("canEditRules");
  const [categories, updated] = await Promise.all([prisma.ruleCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { rules: { orderBy: { sortOrder: "asc" } } } }), getSystemValue<string>("rulesUpdatedAt")]);
  const fields: FieldDef[] = [
    { name: "title", label: "Rule", required: true }, { name: "body", label: "Explanation", type: "textarea", rows: 8, required: true },
    { name: "categoryId", label: "Category", type: "select", options: categories.map((c) => [c.id, c.title]) }, { name: "published", label: "Published", type: "switch", hint: "Switch off to keep working on it in private." },
  ];
  return (
    <>
      <PageHead title="Rules" action={<Button asChild variant="outline"><a href="/rules" target="_blank">View the rules page</a></Button>}>Drag by the dots to change the order. {updated && `Players see that the rules were last updated on ${formatDateTime(updated)}.`}</PageHead>
      <ContentList
        url="/api/dashboard/content/rule-categories" noun="Category" addLabel="Add a category" empty="Add a category first, then write rules in it."
        fields={[{ name: "title", label: "Name", required: true }, { name: "intro", label: "One line about this category (optional)" }]} defaults={{ title: "", intro: "" }}
        items={categories.map((c) => ({
          id: c.id, title: c.title, note: c.intro || undefined, badge: `${c.rules.length} ${c.rules.length === 1 ? "rule" : "rules"}`, values: { title: c.title, intro: c.intro },
          children: <ContentList url="/api/dashboard/content/rules" noun="Rule" addLabel="Add a rule" empty="No rules in this category yet." fields={fields} defaults={{ title: "", body: "", categoryId: c.id, published: true }} items={c.rules.map((r) => ({ id: r.id, title: r.title, note: r.body, badge: r.published ? undefined : "Not published", values: { title: r.title, body: r.body, categoryId: r.categoryId, published: r.published } }))} />,
        }))}
      />
    </>
  );
}

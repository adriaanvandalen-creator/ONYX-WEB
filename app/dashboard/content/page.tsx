import { ContentList } from "@/components/dashboard/content-list";
import type { FieldDef } from "@/components/dashboard/forms";
import { LinkTabs, PageHead } from "@/components/dashboard/ui";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";

export const metadata = { title: "Features and FAQs" };
const FAQ: FieldDef[] = [{ name: "question", label: "Question", required: true }, { name: "answer", label: "Answer", type: "textarea", rows: 6, required: true }, { name: "section", label: "Shown on", type: "select", options: [["packages", "Packages page"], ["join", "How to join page"]] }, { name: "visible", label: "Show on the website", type: "switch" }];

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireStaff("canManageContent");
  const { tab: raw } = await searchParams, tab = raw === "packages" || raw === "join" ? raw : "features", base = "/dashboard/content";
  const features = tab === "features" ? await prisma.feature.findMany({ orderBy: { sortOrder: "asc" } }) : [];
  const faqs = tab === "features" ? [] : await prisma.faq.findMany({ where: { section: tab }, orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHead title="Features and FAQs" />
      <LinkTabs label="Content" current={tab} tabs={[{ key: "features", label: "City features", href: base }, { key: "packages", label: "Questions about packages", href: `${base}?tab=packages` }, { key: "join", label: "Questions about joining", href: `${base}?tab=join` }]} />
      {tab === "features" ? (
        <ContentList
          key={tab} photo url="/api/dashboard/content/features" noun="Feature" addLabel="Add a feature" defaults={{ title: "", body: "", icon: "building", imageUrl: null, visible: true }}
          fields={[{ name: "title", label: "Title", required: true }, { name: "body", label: "Text", type: "textarea", rows: 5, required: true }, { name: "imageUrl", label: "Photo", type: "image", purpose: "features" }, { name: "icon", label: "Icon", type: "icon" }, { name: "visible", label: "Show on the website", type: "switch" }]}
          items={features.map((f) => ({ id: f.id, title: f.title, note: f.body, badge: f.visible ? undefined : "Hidden", image: mediaUrl(f.imageUrl), values: { title: f.title, body: f.body, icon: f.icon, imageUrl: f.imageUrl ? { ref: f.imageUrl, url: mediaUrl(f.imageUrl) } : null, visible: f.visible } }))}
        />
      ) : (
        <ContentList key={tab} url="/api/dashboard/content/faqs" noun="Question" addLabel="Add a question" fields={FAQ} defaults={{ question: "", answer: "", section: tab, visible: true }} items={faqs.map((f) => ({ id: f.id, title: f.question, note: f.answer, badge: f.visible ? undefined : "Hidden", values: { question: f.question, answer: f.answer, section: f.section, visible: f.visible } }))} />
      )}
    </>
  );
}

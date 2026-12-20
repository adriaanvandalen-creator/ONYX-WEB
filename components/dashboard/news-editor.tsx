"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { slugify } from "@/lib/utils";
import { Fields, RemoveButton, toPayload, useSave, type FieldDef, type FormValues } from "./forms";
import { RichText } from "./rich-text";

export function NewsEditor({ id, values, categories, live }: { id?: string; values: FormValues; categories: [string, string][]; live: string | null }) {
  const router = useRouter();
  const [v, setV] = useState(values);
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const { save, busy, errors } = useSave();
  const top: FieldDef[] = [{ name: "title", label: "Title", required: true }, { name: "excerpt", label: "Short summary", type: "textarea", rows: 2, hint: "Shown on the news page and when somebody shares the link." }];
  const publish: FieldDef[] = [
    { name: "status", label: "Status", type: "select", options: [["DRAFT", "Draft"], ["SCHEDULED", "Scheduled"], ["PUBLISHED", "Published"]] },
    { name: "publishedAt", label: v.status === "SCHEDULED" ? "Goes live at" : "Publish date", type: "datetime", hint: v.status === "SCHEDULED" ? "South African time." : "Leave empty to use the moment you publish." },
    { name: "pinned", label: "Pin to the top", type: "switch", hint: "Replaces the post that is pinned now." },
  ];
  const about: FieldDef[] = [{ name: "cover", label: "Cover photo", type: "image", purpose: "news" }, { name: "categoryId", label: "Category", type: "select", options: categories, required: true }, { name: "authorName", label: "Author", required: true }, { name: "tags", label: "Tags", hint: "Separate them with commas." }, { name: "slug", label: "Web address", required: true, hint: `/news/${String(v.slug) || "..."}` }];
  const seo: FieldDef[] = [{ name: "seoTitle", label: "Title for Google (optional)" }, { name: "seoDescription", label: "Description for Google (optional)", type: "textarea", rows: 3 }];
  const set = (k: string, x: unknown) => { setDirty(true); if (k === "slug") setSlugTouched(true); setV((p) => ({ ...p, [k]: x, ...(k === "title" && !slugTouched ? { slug: slugify(String(x)) } : {}) })); };
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const send = async () => {
    const { cover, ...rest } = toPayload([...top, ...publish, ...about, ...seo], v);
    const body = { ...rest, coverUrl: cover, contentHtml: v.contentHtml, tags: String(v.tags).split(",").map((t) => t.trim()).filter(Boolean) };
    const r = await save<{ id: string }>(id ? `/api/dashboard/news/${id}` : "/api/dashboard/news", { method: id ? "PUT" : "POST", body, done: v.status === "PUBLISHED" ? "Post is live" : v.status === "SCHEDULED" ? "Post scheduled" : "Draft saved" });
    if (!r) return;
    setDirty(false);
    if (!id) router.replace(`/dashboard/news/${r.id}`);
  };
  const box = "border bg-black p-5";
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) void send(); }} className="grid items-start gap-5 xl:grid-cols-[1fr_360px]">
      <div className="grid gap-6"><Fields defs={top} values={v} errors={errors} onChange={set} /><RichText label="Post" value={String(v.contentHtml)} onChange={(html) => set("contentHtml", html)} error={errors.contentHtml} /></div>
      <div className="grid gap-5">
        <div className={box}>
          <Fields defs={publish} values={v} errors={errors} onChange={set} />
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3"><Button type="submit" loading={busy}>{v.status === "PUBLISHED" ? "Save and publish" : v.status === "SCHEDULED" ? "Save and schedule" : "Save draft"}</Button>{id && <a href={`/preview/news/${id}`} target="_blank" rel="noreferrer" className="text-link">Preview</a>}{live && <a href={live} target="_blank" rel="noreferrer" className="text-link">View live</a>}</div>
          {dirty && <p className="mt-3 text-sm text-gold" role="status">You have changes that are not saved yet.</p>}
        </div>
        <div className={box}><Fields defs={about} values={v} errors={{ ...errors, cover: errors.coverUrl ?? "" }} onChange={set} /></div>
        <div className={box}><Fields defs={seo} values={v} errors={errors} onChange={set} /></div>
        {id && <div><RemoveButton label="Delete this post" url={`/api/dashboard/news/${id}`} what="this post" done="Post deleted" next="/dashboard/news">It leaves the website at once and cannot be brought back.</RemoveButton></div>}
      </div>
    </form>
  );
}

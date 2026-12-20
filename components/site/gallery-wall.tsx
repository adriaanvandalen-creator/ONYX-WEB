"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Drift } from "@/components/motion/scroll-fx";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ImageUpload } from "@/components/ui/image-upload";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Notice } from "@/components/ui/misc";
import { Checkbox } from "@/components/ui/toggle";
import { ApiError, api, messageOf } from "@/lib/client";
import type { GalleryShot } from "@/lib/data/public";
import { Lightbox } from "./lightbox";

export function GalleryWall({ shots, signedIn, categories }: { shots: GalleryShot[]; signedIn: boolean; categories: readonly string[] }) {
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const present = useMemo(() => categories.filter((c) => shots.some((s) => s.category === c)), [categories, shots]);
  const list = useMemo(() => (filter ? shots.filter((s) => s.category === filter) : shots), [filter, shots]);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div role="group" aria-label="Filter photos" className="flex flex-wrap gap-2">
          {["", ...present].map((c) => (
            <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)} className="press border border-chrome-1/25 px-4 py-2 font-medium text-text hover:border-chrome-1 aria-pressed:border-chrome-1 aria-pressed:bg-chrome-1 aria-pressed:text-void">{c || "Everything"}</button>
          ))}
        </div>
        {signedIn ? <SubmitShot categories={categories} /> : <Link href="/signin?callbackUrl=/gallery" className="text-link">Sign in to submit your shot</Link>}
      </div>
      <p className="sr-only" aria-live="polite">{list.length} photos</p>
      {list.length === 0 && <EmptyState title="No photos here yet">Be the first to send one in.</EmptyState>}
      {/* CSS columns keep every picture at its own shape without measuring anything. */}
      <div key={filter} className="rise columns-1 gap-4 sm:columns-2 xl:columns-3">
        {list.map((s, i) => (
          <button key={s.id} type="button" data-cursor="View" onClick={() => setOpen(i)} className="group relative mb-4 block w-full break-inside-avoid overflow-hidden bg-panel text-left" style={{ aspectRatio: `${s.width} / ${s.height}` }}>
            <Drift zoom={1.22} shift={5}><Image src={s.src} alt={s.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 420px" priority={i < 2} className="photo object-cover" /></Drift>
            <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgb(var(--onyx-void-rgb)/0.8))] px-4 pb-3 pt-10 text-chrome-1 transition-opacity duration-300 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
              <span className="block font-semibold">{s.title}</span>
              {s.credit && <span className="block text-sm text-text/80">Photo by {s.credit}</span>}
            </span>
          </button>
        ))}
      </div>
      <Lightbox shots={list} index={open} onChange={setOpen} />
    </>
  );
}

function SubmitShot({ categories }: { categories: readonly string[] }) {
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState<{ ref: string; url: string }[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(categories[0]);
  const [rights, setRights] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!image[0]) return setErrors({ image: "Choose a screenshot first" });
    setBusy(true); setErrors({});
    try {
      await api("/api/gallery/submit", { body: { title, category, image: image[0].ref, rights } });
      toast.success("Thanks. Staff will look at your shot soon.");
      setOpen(false); setImage([]); setTitle(""); setRights(false);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields); else toast.error(messageOf(err));
    } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen} trigger={<Button variant="light">Submit your shot</Button>} title="Submit your shot" description="Send a screenshot from the city. Staff check each one before it shows here.">
      <form onSubmit={send} className="grid gap-5" noValidate>
        <ImageUpload label="Screenshot" hint="JPG, PNG or WebP, up to 8 MB." purpose="gallery" value={image} onChange={setImage} error={errors.image} />
        <Field label="Title" required error={errors.title}><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Sunset over the docks" /></Field>
        <Field label="Category" required error={errors.category}><Select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <div>
          <label className="flex items-start gap-3 text-sm leading-relaxed"><Checkbox checked={rights} onCheckedChange={(v) => setRights(v === true)} aria-invalid={errors.rights ? true : undefined} className="mt-0.5" />I took this screenshot and ONYX RP may show it on the website.</label>
          {errors.rights && <p role="alert" className="mt-1.5 text-xs font-medium text-danger brightness-125">{errors.rights}</p>}
        </div>
        {errors.form && <Notice tone="danger">{errors.form}</Notice>}
        <Button type="submit" loading={busy} className="justify-self-end">Send for approval</Button>
      </form>
    </Dialog>
  );
}

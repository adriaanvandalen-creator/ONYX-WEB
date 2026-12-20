"use client";

import { ImagePlus, Loader2, X } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { messageOf, uploadImage, type Uploaded } from "@/lib/client";
import { cn } from "@/lib/utils";

/** Picks and uploads images straight away, then hands back stored references. */
export function ImageUpload({ label, hint, purpose, value, onChange, max = 1, error, ratio = "aspect-[3/2]" }: {
  label: string; hint?: string; purpose: string; value: { ref: string; url: string }[]; onChange: (v: Uploaded[] | { ref: string; url: string }[]) => void; max?: number; error?: string; ratio?: string;
}) {
  const id = useId(), input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setProblem("");
    const next = [...value];
    try {
      for (const f of [...files].slice(0, Math.max(0, max - (max === 1 ? 0 : value.length)))) {
        if (f.size > 8 * 1024 * 1024) throw new Error("Images can be up to 8 MB.");
        const up = await uploadImage(f, purpose);
        if (max === 1) next.length = 0;
        next.push(up);
      }
    } catch (e) { setProblem(messageOf(e)); }
    onChange(next); setBusy(false);
    if (input.current) input.current.value = "";
  };
  const full = value.length >= max && max > 1;
  const note = problem || error;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-text">{label}</label>
      <div className="flex flex-wrap gap-3">
        {value.map((v, i) => (
          <div key={v.ref} className={cn("pop-in relative w-40 overflow-hidden border border-chrome-1/15 bg-panel", ratio)}>
            <Image src={v.url} alt={`Upload ${i + 1}`} fill sizes="160px" className="object-cover" />
            <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(value.filter((x) => x.ref !== v.ref))} className="press absolute right-1 top-1 grid h-8 w-8 place-items-center bg-void/85 text-text hover:bg-void"><X className="h-4 w-4" aria-hidden /></button>
          </div>
        ))}
        {!full && (
          <label
            htmlFor={id}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files); }}
            className={cn("grid w-40 cursor-pointer place-items-center border border-dashed border-chrome-1/30 text-center text-sm text-muted transition-colors duration-micro hover:border-chrome-1 hover:text-text has-[:focus-visible]:border-violet", over && "border-chrome-1 text-text", ratio)}
          >
            <span className="grid justify-items-center gap-1.5 px-3">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}
              {busy ? "Uploading" : value.length && max === 1 ? "Replace image" : "Choose an image"}
            </span>
            <input ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple={max > 1} disabled={busy} aria-describedby={hint || note ? `${id}-note` : undefined} onChange={(e) => void add(e.target.files)} className="sr-only" />
          </label>
        )}
      </div>
      {(hint || note) && <p id={`${id}-note`} role={note ? "alert" : undefined} className={cn("text-xs leading-relaxed", note ? "font-medium text-danger brightness-125" : "text-muted")}>{note || hint}</p>}
    </div>
  );
}

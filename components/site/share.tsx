"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";

/** Plain links, so no share script loads and nobody is tracked. */
export function Share({ title, url }: { title: string; url: string }) {
  const [native, setNative] = useState(false);
  useEffect(() => setNative(typeof navigator.share === "function"), []);
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const links = [["WhatsApp", `https://wa.me/?text=${t}%20${u}`], ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`], ["X", `https://x.com/intent/post?text=${t}&url=${u}`]];
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <span className="text-muted">Share</span>
      {links.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noreferrer" className="text-link">{name}</a>)}
      {native && <button type="button" onClick={() => void navigator.share({ title, url }).catch(() => {})} className="text-link">More</button>}
      <CopyButton value={url} label="Copy link" />
    </div>
  );
}

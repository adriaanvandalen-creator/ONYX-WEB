"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useState } from "react";
import { PackageRow } from "@/components/site/package-row";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Drawer } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { formatZAR, parseZAR } from "@/lib/format";
import { slugify } from "@/lib/utils";
import { Fields, toPayload, useSave, type FieldDef, type FormValues, type StoredImage } from "./forms";

const FACE: FieldDef[] = [
  { name: "name", label: "Name", required: true, half: true },
  { name: "slug", label: "Web address", required: true, half: true, hint: "Used in the checkout link, for example vvip-plus." },
  { name: "subtitle", label: "Line under the name", required: true, half: true },
  { name: "badgeText", label: "Label on the photo", half: true, hint: "For example Most popular. Leave empty for none." },
  { name: "entitlementText", label: "What you get, in one line", required: true },
  { name: "image", label: "Photo", type: "image", purpose: "packages" },
  { name: "crownStyle", label: "Crown", type: "select", options: [["SILVER", "Silver"], ["PLATINUM", "Platinum"], ["GOLD", "Gold"]], half: true },
  { name: "accentColor", label: "Crown colour (optional)", type: "color", half: true, hint: "Replaces the crown's own colour." },
  { name: "description", label: "Longer description (optional)", type: "textarea", rows: 3 },
];
const PRICE: FieldDef[] = [
  { name: "price", label: "Price in rand", required: true, half: true },
  { name: "interval", label: "Charged", type: "select", options: [["MONTHLY", "Every month"], ["QUARTERLY", "Every 3 months"], ["YEARLY", "Every year"]], half: true },
  { name: "carsPerMonth", label: "Car requests per month", type: "number", half: true },
  { name: "stockLimit", label: "Most subscribers at once", type: "number", half: true, hint: "Leave empty for no limit." },
  { name: "walkInMlo", label: "Walk-in MLO", type: "switch", half: true },
  { name: "priorityQueue", label: "Priority queue", type: "switch", half: true },
  { name: "discordRoleId", label: "Discord role ID", hint: "The bot gives subscribers this role. Right-click the role in Discord and choose Copy Role ID." },
  { name: "visible", label: "On sale", type: "switch", half: true, hint: "Shown on the website." },
  { name: "featured", label: "Featured", type: "switch", half: true, hint: "Picked first on the packages page." },
];
const ALL = [...FACE, ...PRICE];
interface Perk { key: number; label: string; icon: string }

function Editor({ id, values, perks: first, subscribers, icons, onDone }: { id?: string; values: FormValues; perks: { label: string; icon: string }[]; subscribers: number; icons: string[]; onDone: () => void }) {
  const [v, setV] = useState(values);
  const [perks, setPerks] = useState<Perk[]>(first.map((p, key) => ({ ...p, key })));
  const [nextKey, setNextKey] = useState(first.length);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [asking, setAsking] = useState(false);
  const { save, busy, errors } = useSave();
  const set = (k: string, x: unknown) => { if (k === "slug") setSlugTouched(true); setV((p) => ({ ...p, [k]: x, ...(k === "name" && !slugTouched ? { slug: slugify(String(x)) } : {}) })); };
  const move = (i: number, d: number) => setPerks((p) => { const n = [...p]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const cents = parseZAR(String(v.price)) ?? 0, was = parseZAR(String(values.price)) ?? 0;
  const send = async () => {
    const { image, ...body } = toPayload(ALL, v);
    const ok = await save(id ? `/api/dashboard/packages/${id}` : "/api/dashboard/packages", { method: id ? "PUT" : "POST", body: { ...body, imageUrl: image, perks: perks.filter((p) => p.label.trim()).map(({ label, icon }) => ({ label, icon })) }, done: id ? "Package saved" : "Package added" });
    if (ok) onDone();
    return ok !== false;
  };
  return (
    <form noValidate className="grid gap-9" onSubmit={(e) => { e.preventDefault(); if (busy) return; if (id && cents !== was && subscribers > 0) setAsking(true); else void send(); }}>
      <div><p className="mb-2 text-sm font-medium">How it looks on the website</p>
        <PackageRow className="pointer-events-none" action="Subscribe" pkg={{ name: String(v.name) || "Name", subtitle: String(v.subtitle), entitlementText: String(v.entitlementText), priceCents: cents, interval: v.interval as "MONTHLY", crownStyle: v.crownStyle as "GOLD", badgeText: String(v.badgeText) || null, accentColor: /^#[0-9a-f]{6}$/i.test(String(v.accentColor)) ? String(v.accentColor) : null, image: (v.image as StoredImage | null)?.url ?? null, soldOut: false }} />
      </div>
      <Fields defs={FACE} values={v} errors={{ ...errors, image: errors.imageUrl ?? "" }} onChange={set} />
      <fieldset>
        <legend className="mb-3 text-lg font-semibold">Perks</legend>
        <ul className="grid gap-2">
          {perks.map((p, i) => (
            <li key={p.key} className="flex items-center gap-2">
              <Select aria-label={`Icon for perk ${i + 1}`} value={p.icon} onChange={(e) => setPerks((l) => l.map((x) => (x.key === p.key ? { ...x, icon: e.target.value } : x)))} className="w-32 shrink-0">{icons.map((k) => <option key={k}>{k}</option>)}</Select>
              <Input aria-label={`Perk ${i + 1}`} value={p.label} maxLength={80} onChange={(e) => setPerks((l) => l.map((x) => (x.key === p.key ? { ...x, label: e.target.value } : x)))} />
              <span className="flex shrink-0">
                <Button variant="ghost" size="icon" aria-label={`Move perk ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" aria-hidden /></Button>
                <Button variant="ghost" size="icon" aria-label={`Move perk ${i + 1} down`} disabled={i === perks.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" aria-hidden /></Button>
                <Button variant="ghost" size="icon" aria-label={`Remove perk ${i + 1}`} onClick={() => setPerks((l) => l.filter((x) => x.key !== p.key))}><X className="h-4 w-4" aria-hidden /></Button>
              </span>
            </li>
          ))}
        </ul>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => { setPerks((l) => [...l, { key: nextKey, label: "", icon: "gem" }]); setNextKey(nextKey + 1); }}>Add a perk</Button>
      </fieldset>
      <fieldset><legend className="mb-3 text-lg font-semibold">Price and rules</legend><Fields defs={PRICE} values={v} errors={errors} onChange={set} /></fieldset>
      <Button type="submit" loading={busy} className="justify-self-start">{id ? "Save package" : "Add package"}</Button>
      <ConfirmDialog
        open={asking} onOpenChange={setAsking} danger={false} confirmLabel="Change the price" title={`Change the price to ${formatZAR(cents)}?`}
        description={`New subscribers pay ${formatZAR(cents)}. The ${subscribers === 1 ? "one person who subscribes" : `${subscribers} people who subscribe`} now keep paying what they pay today. You can move someone to the new price on their subscription page.`}
        onConfirm={send}
      />
    </form>
  );
}

export function PackageDrawer({ label, ...props }: { label: string; id?: string; values: FormValues; perks: { label: string; icon: string }[]; subscribers: number; icons: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Drawer open={open} onOpenChange={setOpen} className="max-w-[1120px]" trigger={<Button variant={props.id ? "outline" : "primary"} size={props.id ? "sm" : "md"}>{label}</Button>} title={props.id ? `Edit ${String(props.values.name)}` : "Add a package"}>
      <Editor {...props} onDone={() => setOpen(false)} />
    </Drawer>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/toggle";
import { ACCESS_GROUPS, PERMISSION_KEYS, cleanAccess } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { ActionDialog, useSave } from "./forms";

type Level = "CUSTOM" | "SUPPORT" | "MODERATOR" | "ADMIN" | "OWNER";
const LEVELS: [Level, string][] = [["CUSTOM", "Only the pages I tick"], ["SUPPORT", "Support role"], ["MODERATOR", "Moderator role"], ["ADMIN", "Admin role"], ["OWNER", "Owner, sees and changes everything"]];
export type StandardAccess = Record<"SUPPORT" | "MODERATOR" | "ADMIN", string[]>;

interface Props {
  button: string; title: string; url: string; method?: "POST" | "PUT"; standard: StandardAccess; primary?: boolean;
  /** Who this is for and what they have now. Without it, the form asks who to add. */
  access?: { role: string; customAccess: boolean; accessKeys: string[] };
  /** Sent along for somebody who has not signed in yet. */
  who?: { who: string; label: string };
}

function AccessForm({ url, method = "POST", standard, access, who, onSaved }: Props & { onSaved: () => void }) {
  const { save, busy, errors, setErrors } = useSave();
  const fresh = !access || access.role === "PLAYER";
  const [id, setId] = useState(who?.who ?? ""), [label, setLabel] = useState(who?.label ?? "");
  const [level, setLevel] = useState<Level>(fresh || access.customAccess ? "CUSTOM" : (access.role as Level));
  const [keys, setKeys] = useState<string[]>(access?.customAccess ? access.accessKeys : []);
  const shown: readonly string[] = level === "CUSTOM" ? keys : level === "OWNER" ? PERMISSION_KEYS : standard[level];
  const locked = level !== "CUSTOM";
  const toggle = (key: string, on: boolean) => {
    setErrors({});
    // Closing a page also takes away the extra actions on it.
    const gone = new Set([key, ...ACCESS_GROUPS.flatMap((g) => g.items).filter((i) => i.needs === key).map((i) => i.key)]);
    setKeys((now) => (on ? cleanAccess([...now, key]) : now.filter((k) => !gone.has(k))));
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    const adding = !access || who;
    const r = await save<{ state?: string }>(url, { method, body: { access: level, keys, ...(adding ? { who: id, label } : {}) }, done: adding ? undefined : "Access saved" });
    if (r && adding) toast.success(r.state === "waiting" ? "Saved. Their access starts when they sign in with Discord." : "Added. The dashboard is open for them now.");
    if (r) onSaved();
  };
  return (
    <form noValidate onSubmit={submit} className="grid gap-7">
      {!access && (
        <div className="grid gap-5">
          <Field label="Discord user ID" required error={errors.who} hint="In Discord, right-click their name and choose Copy User ID. Switch on Developer Mode first, under User Settings, Advanced. An email works too if they have an account here."><Input value={id} inputMode="text" autoComplete="off" onChange={(e) => setId(e.target.value)} /></Field>
          <Field label="Name (optional)" error={errors.label} hint="So you recognise them until they sign in."><Input value={label} maxLength={60} autoComplete="off" onChange={(e) => setLabel(e.target.value)} /></Field>
        </div>
      )}
      <Field label="What they may open" hint={level === "CUSTOM" ? "They do not see anything you leave out." : level === "OWNER" ? "Owners can also add and remove staff, including other owners." : "This follows the role. You can change what a role may do under Settings, Roles."}>
        <Select value={level} onChange={(e) => { const next = e.target.value as Level; if (next === "CUSTOM" && level !== "OWNER") setKeys(cleanAccess(shown)); setLevel(next); }}>{LEVELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      </Field>
      <div className={cn("grid gap-6 sm:grid-cols-2", locked && "opacity-60")}>
        {ACCESS_GROUPS.map((g) => (
          <fieldset key={g.title} disabled={locked} className="min-w-0">
            <legend className="mb-2.5 text-sm text-muted">{g.title}</legend>
            <div className="grid gap-2.5">
              {g.items.map((i) => <label key={i.key} className={cn("flex items-start gap-2.5 leading-snug", i.needs && "ml-7")}><Checkbox checked={shown.includes(i.key)} disabled={locked} onCheckedChange={(c) => toggle(i.key, c === true)} className="mt-0.5 shrink-0" />{i.label}</label>)}
            </div>
          </fieldset>
        ))}
      </div>
      {errors.keys && <p role="alert" className="-mt-3 text-sm font-medium text-danger brightness-125">{errors.keys}</p>}
      <Button type="submit" loading={busy} className="justify-self-start">{access ? "Save access" : "Add to staff"}</Button>
    </form>
  );
}

/** Opens the form that decides what one person may see in the dashboard. */
export function AccessDrawer(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Drawer open={open} onOpenChange={setOpen} title={props.title} trigger={<Button size={props.primary ? "md" : "sm"} variant={props.primary ? undefined : "outline"}>{props.button}</Button>}>
      <AccessForm {...props} onSaved={() => setOpen(false)} />
    </Drawer>
  );
}

export function RemoveAccess({ name, url }: { name: string; url: string }) {
  return <ActionDialog button={{ label: "Remove access", variant: "ghost", size: "sm" }} danger title={`Remove access for ${name}?`} description="The dashboard closes for them on their next click. Their player account stays." confirm="Remove access" url={url} method="DELETE" done="Access removed" />;
}

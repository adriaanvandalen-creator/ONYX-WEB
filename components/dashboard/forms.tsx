"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ICONS } from "@/components/site/icons";
import { Button, type ButtonProps } from "@/components/ui/button";
import { ConfirmDialog, Drawer } from "@/components/ui/dialog";
import { ImageUpload } from "@/components/ui/image-upload";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Checkbox, Switch } from "@/components/ui/toggle";
import { ApiError, api, messageOf } from "@/lib/client";
import { cn } from "@/lib/utils";

export type FormValues = Record<string, unknown>;
export interface StoredImage { ref: string; url: string }
export interface FieldDef {
  name: string; label: string;
  type?: "text" | "textarea" | "number" | "email" | "url" | "select" | "switch" | "image" | "icon" | "datetime" | "checks" | "color";
  options?: [string, string][]; hint?: string; required?: boolean; purpose?: string; rows?: number; half?: boolean; placeholder?: string;
  /** Only shown while another field has this value. */
  when?: [string, unknown];
}

/** Sends a change, reports the result and refreshes the page data. Returns false when it did not work. */
export function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useCallback(async <T = { ok: true }>(url: string, opts: { method?: string; body?: unknown; done?: string; refresh?: boolean }): Promise<T | false> => {
    setBusy(true); setErrors({});
    try {
      const r = await api<T>(url, { method: opts.method ?? "POST", body: opts.body });
      if (opts.done) toast.success(opts.done);
      if (opts.refresh !== false) router.refresh();
      return r;
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fields);
      toast.error(messageOf(e));
      return false;
    } finally { setBusy(false); }
  }, [router]);
  return { save, busy, errors, setErrors };
}

export const toPayload = (fields: FieldDef[], v: FormValues) => Object.fromEntries(fields.map((f) => [f.name, f.type === "image" ? ((v[f.name] as StoredImage | null)?.ref ?? "") : v[f.name]]));

function Control({ def, value, error, onChange }: { def: FieldDef; value: unknown; error?: string; onChange: (v: unknown) => void }) {
  const { label, hint, required } = def, text = String(value ?? "");
  switch (def.type) {
    case "switch":
      return <label className="flex items-start justify-between gap-5"><span><span className="block font-medium">{label}</span>{hint && <span className="text-sm text-muted">{hint}</span>}</span><Switch checked={Boolean(value)} onCheckedChange={onChange} className="mt-0.5" /></label>;
    case "image":
      return <ImageUpload label={label} hint={hint} purpose={def.purpose!} value={value ? [value as StoredImage] : []} onChange={(v) => onChange(v[0] ?? null)} error={error} />;
    case "icon":
      return (
        <fieldset className="grid gap-1.5"><legend className="mb-1.5 text-sm font-medium">{label}</legend>
          <div className="flex flex-wrap gap-1.5">{Object.entries(ICONS).map(([k, I]) => <button key={k} type="button" aria-pressed={k === value} aria-label={k} onClick={() => onChange(k)} className="press grid h-10 w-10 place-items-center border border-chrome-1/20 text-muted hover:text-text aria-pressed:border-violet aria-pressed:bg-purple aria-pressed:text-chrome-1"><I className="h-5 w-5" aria-hidden /></button>)}</div>
        </fieldset>
      );
    case "checks": {
      const on = (value as string[]) ?? [];
      return (
        <fieldset><legend className="mb-2 text-sm font-medium">{label}</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2.5">{def.options!.map(([v, l]) => <label key={v} className="flex items-center gap-2.5"><Checkbox checked={on.includes(v)} onCheckedChange={(c) => onChange(c ? [...on, v] : on.filter((x) => x !== v))} />{l}</label>)}</div>
          {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
        </fieldset>
      );
    }
    case "color":
      return (
        <div className="flex items-end gap-2">
          <Field label={label} hint={hint} error={error} className="flex-1"><Input value={text} placeholder="None" onChange={(e) => onChange(e.target.value)} /></Field>
          <input type="color" aria-label={`Pick ${label.toLowerCase()}`} value={/^#[0-9a-f]{6}$/i.test(text) ? text : "#ffffff"} onChange={(e) => onChange(e.target.value)} className="h-11 w-12 cursor-pointer self-start border border-chrome-1/20 bg-void p-1 [margin-top:1.55rem]" />
        </div>
      );
    case "select":
      return <Field label={label} hint={hint} error={error} required={required}><Select value={text} onChange={(e) => onChange(e.target.value)}>{!text && <option value="" disabled>Choose one</option>}{def.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>;
    case "textarea":
      return <Field label={label} hint={hint} error={error} required={required}><Textarea rows={def.rows ?? 4} value={text} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} /></Field>;
    default:
      return <Field label={label} hint={hint} error={error} required={required}><Input type={def.type === "datetime" ? "datetime-local" : (def.type ?? "text")} inputMode={def.type === "number" ? "numeric" : undefined} value={text} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} /></Field>;
  }
}

/** Draws a form from a list of field definitions. The parent owns the values. */
export function Fields({ defs, values, errors = {}, onChange }: { defs: FieldDef[]; values: FormValues; errors?: Record<string, string>; onChange: (name: string, value: unknown) => void }) {
  return (
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
      {defs.filter((d) => !d.when || values[d.when[0]] === d.when[1]).map((d) => <div key={d.name} className={cn("min-w-0", !d.half && "sm:col-span-2")}><Control def={d} value={values[d.name]} error={errors[d.name]} onChange={(v) => onChange(d.name, v)} /></div>)}
    </div>
  );
}

export function EditForm({ fields, values, url, method, body, done, submit = "Save", onSaved }: { fields: FieldDef[]; values: FormValues; url: string; body?: FormValues; method?: string; done: string; submit?: string; onSaved?: () => void }) {
  const [v, setV] = useState(values);
  const { save, busy, errors } = useSave();
  return (
    <form noValidate className="grid gap-7" onSubmit={async (e) => { e.preventDefault(); e.stopPropagation(); if (!busy && (await save(url, { method, body: { ...body, ...toPayload(fields, v) }, done }))) onSaved?.(); }}>
      <Fields defs={fields} values={v} errors={errors} onChange={(k, x) => setV((p) => ({ ...p, [k]: x }))} />
      <Button type="submit" loading={busy} className="justify-self-start">{submit}</Button>
    </form>
  );
}

type Trigger = { label: string; variant?: ButtonProps["variant"]; size?: ButtonProps["size"] };
const TriggerButton = ({ label, variant = "outline", size = "md" }: Trigger) => ({ variant, size, children: label });

/** A button that opens a drawer with a form in it. */
export function EditDrawer({ button, title, description, ...form }: { button: Trigger; title: string; description?: string } & Omit<Parameters<typeof EditForm>[0], "onSaved">) {
  const [open, setOpen] = useState(false);
  return <Drawer open={open} onOpenChange={setOpen} trigger={<Button {...TriggerButton(button)} />} title={title} description={description}><EditForm {...form} onSaved={() => setOpen(false)} /></Drawer>;
}

/** A button that opens a drawer showing content rendered on the server. */
export function DetailDrawer({ button, title, children }: { button: Trigger; title: string; children: ReactNode }) {
  return <Drawer trigger={<Button {...TriggerButton(button)} />} title={title} className="max-w-2xl">{children}</Drawer>;
}

/** A button that asks first, collects any details it needs, then sends the change. */
export function ActionDialog({ button, title, description, phrase, confirm, danger = false, url, method, body, fields = [], values = {}, done, next }: {
  button: Trigger; title: string; description: ReactNode; phrase?: string; confirm: string; danger?: boolean; url: string; method?: string; body?: FormValues; fields?: FieldDef[]; values?: FormValues; done: string; next?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState(values);
  const { save, errors, setErrors } = useSave();
  return (
    <ConfirmDialog
      trigger={<Button {...TriggerButton(button)} />} title={title} description={description} phrase={phrase} confirmLabel={confirm} danger={danger}
      onOpenChange={(o) => { if (o) { setV(values); setErrors({}); } }}
      onConfirm={async () => {
        const sends = fields.length > 0 || body;
        if ((await save(url, { method, body: sends ? { ...body, ...toPayload(fields, v) } : undefined, done })) === false) return false;
        if (next) router.push(next);
      }}
    >
      {fields.length > 0 && <Fields defs={fields} values={v} errors={errors} onChange={(k, x) => setV((p) => ({ ...p, [k]: x }))} />}
    </ConfirmDialog>
  );
}

/** One click, no questions. For changes that are easy to undo. */
export function ActionButton({ button, url, method, body, done }: { button: Trigger; url: string; method?: string; body?: FormValues; done: string }) {
  const { save, busy } = useSave();
  return <Button {...TriggerButton(button)} loading={busy} onClick={() => save(url, { method, body, done })} />;
}

export function RemoveButton({ url, what, children, done, next, label }: { url: string; what: string; children?: ReactNode; done: string; next?: string; label?: string }) {
  const router = useRouter();
  const { save } = useSave();
  return (
    <ConfirmDialog
      trigger={label ? <Button variant="danger">{label}</Button> : <Button variant="ghost" size="icon" aria-label={`Delete ${what}`}><Trash2 className="h-[1.1rem] w-[1.1rem]" aria-hidden /></Button>}
      title={`Delete ${what}?`} description={children ?? "This cannot be undone."} phrase="DELETE" confirmLabel="Delete"
      onConfirm={async () => { if ((await save(url, { method: "DELETE", done })) === false) return false; if (next) router.push(next); }}
    />
  );
}

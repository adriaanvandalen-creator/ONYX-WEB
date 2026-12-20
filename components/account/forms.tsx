"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { ImageUpload } from "@/components/ui/image-upload";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/toggle";
import { ApiError, api, messageOf } from "@/lib/client";
import { CANCEL_REASONS } from "@/lib/validation/public";

type Shots = { ref: string; url: string }[];
const fieldsOf = (e: unknown) => (e instanceof ApiError ? e.fields : {});

export function CarRequestForm({ left }: { left: number }) {
  const router = useRouter();
  const [v, setV] = useState({ carName: "", referenceUrl: "", notes: "" });
  const [shots, setShots] = useState<Shots>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErrors({});
    try {
      await api("/api/car-requests", { body: { ...v, imageUrls: shots.map((s) => s.ref) } });
      toast.success("Request sent. You can follow it here.");
      setV({ carName: "", referenceUrl: "", notes: "" }); setShots([]);
      router.refresh();
    } catch (err) { const f = fieldsOf(err); if (Object.keys(f).length) setErrors(f); else toast.error(messageOf(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={send} noValidate className="grid gap-5">
      <Field label="Car" required hint="Make and model, for example BMW M4 Competition." error={errors.carName}><Input value={v.carName} onChange={set("carName")} maxLength={80} /></Field>
      <Field label="Link to the model (optional)" hint="A gta5-mods.com page helps staff find the right version." error={errors.referenceUrl}><Input type="url" inputMode="url" placeholder="https://" value={v.referenceUrl} onChange={set("referenceUrl")} /></Field>
      <ImageUpload label="Pictures (optional)" purpose="cars" max={4} value={shots} onChange={setShots} error={errors.imageUrls} />
      <Field label="Anything staff should know?" error={errors.notes}><Textarea rows={3} value={v.notes} onChange={set("notes")} maxLength={1000} /></Field>
      <Button type="submit" loading={busy} disabled={left < 1} className="justify-self-start">Send request</Button>
    </form>
  );
}

export function CancelSubscription({ until, tier }: { until: string; tier: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");
  return (
    <ConfirmDialog
      trigger={<Button variant="danger">Cancel subscription</Button>}
      title={`Cancel ${tier}?`}
      description={`You keep every perk until ${until}. After that your Discord role, car requests and walk-in MLO stop, and you are not charged again.`}
      confirmLabel="Cancel subscription"
      onConfirm={async () => {
        if (!reason) { setError("Pick a reason"); return false; }
        try {
          await api("/api/account/cancel", { body: { reason, detail: detail || undefined } });
          toast.success("Your subscription is cancelled.");
          router.refresh();
        } catch (e) { toast.error(messageOf(e)); return false; }
      }}
    >
      <Field label="Why are you leaving?" required error={error}><Select value={reason} onChange={(e) => { setReason(e.target.value); setError(""); }}><option value="" disabled>Choose a reason</option>{CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}</Select></Field>
      <Field label="Want to tell us more? (optional)"><Textarea rows={3} maxLength={500} value={detail} onChange={(e) => setDetail(e.target.value)} /></Field>
    </ConfirmDialog>
  );
}

export function LinkCode() {
  const router = useRouter();
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!code) return;
    const tick = () => {
      const s = Math.max(0, Math.round((new Date(code.expiresAt).getTime() - Date.now()) / 1000));
      setLeft(s);
      // Picks up the link shortly after it is used in the city.
      if (s > 0 && s % 10 === 0) router.refresh();
      if (s === 0) setCode(null);
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [code, router]);
  const create = async () => {
    setBusy(true);
    try { setCode(await api("/api/account/link-code", { body: {} })); } catch (e) { toast.error(messageOf(e)); } finally { setBusy(false); }
  };
  if (!code) return <Button onClick={create} loading={busy}>Get a link code</Button>;
  return (
    <div className="pop-in border bg-black p-5">
      <p className="text-muted">Join the city and type this in chat:</p>
      <div className="mt-2 flex flex-wrap items-center gap-4"><code className="text-[1.6rem] font-semibold tracking-wide text-text">/link {code.code}</code><CopyButton value={`/link ${code.code}`} label="Copy" /></div>
      <p className="tabular mt-3 text-sm text-muted">Works for {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} more</p>
    </div>
  );
}

export function SettingsForm({ email, emailUpdates, emailNews }: { email: string; emailUpdates: boolean; emailNews: boolean }) {
  const router = useRouter();
  const [v, setV] = useState({ email, emailUpdates, emailNews });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { await api("/api/account/settings", { method: "PATCH", body: v }); toast.success("Settings saved"); router.refresh(); } catch (err) { const m = fieldsOf(err).email; if (m) setError(m); else toast.error(messageOf(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} noValidate className="grid gap-6">
      <Field label="Email address" hint="Invoices and ticket replies go here." error={error} className="max-w-md"><Input type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field>
      {([["emailUpdates", "Updates about my requests", "Car requests, applications, tickets and gallery shots."], ["emailNews", "News from the city", "Events and announcements, a few times a month at most."]] as const).map(([k, label, hint]) => (
        <label key={k} className="flex max-w-xl items-start justify-between gap-6"><span><span className="block font-medium text-text">{label}</span><span className="text-sm text-muted">{hint}</span></span><Switch checked={v[k]} onCheckedChange={(c) => setV({ ...v, [k]: c })} className="mt-1" /></label>
      ))}
      <p className="max-w-xl text-sm text-muted">We always send invoices and messages about your payments.</p>
      <Button type="submit" loading={busy} className="justify-self-start">Save settings</Button>
    </form>
  );
}

export function PrivacyTools({ deletionPending }: { deletionPending: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/account/export", { method: "POST" });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error?.message ?? "The download failed. Try again.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "onyx-rp-my-data.json";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { toast.error(messageOf(e)); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="outline" onClick={download} loading={busy}>Download my data</Button>
      {deletionPending ? <p className="text-muted">We have your deletion request and will handle it within 30 days.</p> : (
        <ConfirmDialog
          trigger={<Button variant="danger">Delete my account</Button>}
          title="Delete your account?"
          description="We cancel any subscription, then remove your details, applications, tickets and gallery shots. This cannot be undone. Invoices stay for five years because tax law requires it."
          phrase="DELETE"
          confirmLabel="Request deletion"
          onConfirm={async () => { try { await api("/api/account/deletion", { body: {} }); toast.success("We have your request. Check your email."); router.refresh(); } catch (e) { toast.error(messageOf(e)); return false; } }}
        />
      )}
    </div>
  );
}

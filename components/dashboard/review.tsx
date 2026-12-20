"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/input";
import { useSave } from "./forms";
import { useSelection } from "./select";

const CANNED: [string, string][] = [
  ["Welcome", "Welcome to the city. Read the rules once more before you connect, and introduce yourself on Discord when you land."],
  ["Backstory is too thin", "We like the idea, but we do not know your character yet. Tell us where they come from, what they want and what could trip them up."],
  ["Terms need work", "Some of your roleplay terms are not right yet. Read the rules page again and explain them in your own words."],
  ["Scenario answers are short", "Walk us through the scenarios step by step. We want to see what your character does and why."],
  ["Copied answers", "Parts of this application match text we have seen before. Write it in your own words and send it again."],
];

function CannedReply({ onPick }: { onPick: (text: string) => void }) {
  return <Field label="Start from a ready reply"><Select value="" onChange={(e) => { const t = CANNED.find(([l]) => l === e.target.value); if (t) onPick(t[1]); }}><option value="">Choose one</option>{CANNED.map(([l]) => <option key={l}>{l}</option>)}</Select></Field>;
}

export function ReviewPanel({ id, score, staffNotes, decided, next }: { id: string; score: number | null; staffNotes: string; decided: boolean; next: string | null }) {
  const router = useRouter();
  const { save, busy, errors } = useSave();
  const [s, setS] = useState(score === null ? "" : String(score));
  const [notes, setNotes] = useState(staffNotes);
  const [note, setNote] = useState("");
  const url = `/api/dashboard/applications/${id}`;
  // Updates the counter in the menu, but only once the next page is open: refreshing earlier would cancel the move.
  const moved = useRef(false);
  useEffect(() => () => { if (moved.current) router.refresh(); }, [router]);
  const decide = async (status: "APPROVED" | "DENIED" | "CHANGES_REQUESTED", done: string) => {
    const ok = await save<{ report?: string | null }>(url, { body: { status, note, score: s, staffNotes: notes }, refresh: false });
    if (ok) toast.success(done, ok.report ? { description: ok.report, duration: 10_000 } : undefined);
    if (ok) {
      moved.current = true;
      router.push(next ? `/dashboard/applications/${next}` : "/dashboard/applications?status=PENDING");
    }
    return ok !== false;
  };
  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        <Field label="Score out of 10"><Select value={s} onChange={(e) => setS(e.target.value)}><option value="">No score</option>{Array.from({ length: 11 }, (_, i) => <option key={i}>{i}</option>)}</Select></Field>
        <Field label="Notes for staff"><Textarea rows={4} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} /></Field>
        <Button variant="outline" size="sm" loading={busy} className="justify-self-start" onClick={() => save(url, { body: { score: s, staffNotes: notes }, done: "Notes saved" })}>Save notes</Button>
      </div>
      {!decided && (
        <div className="grid gap-4 border-t pt-6">
          <CannedReply onPick={setNote} />
          <Field label="Message to the player" hint="Sent by email and Discord. They see it in their account too. Approving also sends them an invite to your Discord." error={errors.note}><Textarea rows={5} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} /></Field>
          <Button loading={busy} onClick={() => decide("APPROVED", "Approved. The player is on the whitelist.")}>Approve</Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="outline" disabled={busy || !note.trim()} onClick={() => decide("CHANGES_REQUESTED", "Sent back for changes")}>Ask for changes</Button>
            <ConfirmDialog trigger={<Button variant="danger" disabled={busy || !note.trim()}>Deny</Button>} title="Deny this application?" description="The player gets your message and can apply again later." confirmLabel="Deny" onConfirm={() => decide("DENIED", "Application denied")} />
          </div>
          {!note.trim() && <p className="text-sm text-muted">Write a message before you deny or ask for changes.</p>}
        </div>
      )}
    </div>
  );
}

/** Sends the Discord invite once more, with a new link when the old one ran out or was used. */
export function SendInvite({ id }: { id: string }) {
  const { save, busy } = useSave();
  return <Button variant="outline" size="sm" loading={busy} onClick={async () => { const r = await save<{ report: string }>(`/api/dashboard/applications/${id}/invite`, {}); if (r) toast(r.report, { duration: 10_000 }); }}>Send the invite again</Button>;
}

/** Shows up once rows are ticked. */
export function BulkReview() {
  const { ids, set } = useSelection();
  const { save } = useSave();
  const [note, setNote] = useState("");
  if (!ids.length) return null;
  const go = (status: "APPROVED" | "DENIED") => async () => {
    const r = await save<{ done: number; skipped: number }>("/api/dashboard/applications/bulk", { body: { ids, status, note }, done: `${ids.length === 1 ? "Application" : `${ids.length} applications`} handled` });
    if (r === false) return false;
    set([]); setNote("");
  };
  const body = <><CannedReply onPick={setNote} /><Field label="Message to every player"><Textarea rows={4} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} /></Field></>;
  return (
    <div className="rise sticky top-2 z-30 mb-3 flex flex-wrap items-center gap-3 border border-violet bg-panel px-4 py-3">
      <p className="mr-auto font-semibold">{ids.length} selected</p>
      <ConfirmDialog trigger={<Button size="sm">Approve</Button>} danger={false} title={`Approve ${ids.length}?`} description="They go on the whitelist and get your message with an invite to your Discord." confirmLabel="Approve" onConfirm={go("APPROVED")}>{body}</ConfirmDialog>
      <ConfirmDialog trigger={<Button size="sm" variant="danger">Deny</Button>} title={`Deny ${ids.length}?`} description="They get your message and can apply again later." phrase="DENY" confirmLabel="Deny" onConfirm={go("DENIED")}>{body}</ConfirmDialog>
      <Button size="sm" variant="ghost" onClick={() => set([])}>Clear</Button>
    </div>
  );
}

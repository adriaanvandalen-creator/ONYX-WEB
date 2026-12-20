"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/ui/image-upload";
import { Field, Select, Textarea } from "@/components/ui/input";
import { useSave } from "./forms";

const STATUS: [string, string][] = [["OPEN", "Open"], ["PENDING", "Waiting for the player"], ["RESOLVED", "Resolved"], ["CLOSED", "Closed"]];

export function StaffReply({ id, closed }: { id: string; closed: boolean }) {
  const { save, busy, errors } = useSave();
  const [internal, setInternal] = useState(false);
  const [body, setBody] = useState("");
  const [shot, setShot] = useState<{ ref: string; url: string }[]>([]);
  const send = async (status?: string) => {
    if (await save(`/api/dashboard/tickets/${id}`, { body: { body, internal, attachment: shot[0]?.ref ?? "", status }, done: internal ? "Note saved" : "Reply sent" })) { setBody(""); setShot([]); }
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!busy) void send(); }} className={internal ? "border border-gold/40 bg-gold/10 p-5" : "border bg-black p-5"}>
      <div role="group" aria-label="Who reads this" className="mb-4 flex gap-2">{([[false, "Reply to the player"], [true, "Internal note"]] as const).map(([v, l]) => <button key={l} type="button" aria-pressed={internal === v} onClick={() => setInternal(v)} className="press border border-chrome-1/20 px-4 py-2 font-medium text-muted hover:text-text aria-pressed:border-chrome-1 aria-pressed:text-text">{l}</button>)}</div>
      <Field label={internal ? "Only staff can read this" : "Your reply"} error={errors.body}><Textarea rows={6} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      <div className="mt-4"><ImageUpload label="Picture (optional)" purpose="tickets" value={shot} onChange={setShot} error={errors.attachment} /></div>
      <div className="mt-5 flex flex-wrap gap-2.5"><Button type="submit" loading={busy}>{internal ? "Save note" : "Send reply"}</Button>{!internal && !closed && <Button variant="outline" disabled={busy || !body.trim()} onClick={() => send("RESOLVED")}>Send and mark as resolved</Button>}</div>
    </form>
  );
}

export function TicketControls({ id, status, assigneeId, staff }: { id: string; status: string; assigneeId: string; staff: [string, string][] }) {
  const { save } = useSave();
  const [v, setV] = useState({ status, assigneeId });
  const change = async (next: Partial<typeof v>) => {
    const before = v;
    setV({ ...v, ...next });
    if ((await save(`/api/dashboard/tickets/${id}`, { method: "PATCH", body: next, done: "Ticket updated" })) === false) setV(before);
  };
  return (
    <div className="grid gap-4">
      <Field label="Status"><Select value={v.status} onChange={(e) => change({ status: e.target.value })}>{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
      <Field label="Assigned to"><Select value={v.assigneeId} onChange={(e) => change({ assigneeId: e.target.value })}><option value="">Nobody</option>{staff.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/ui/image-upload";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { ApiError, api, messageOf } from "@/lib/client";
import { TICKET_CATEGORIES, ticketSchema } from "@/lib/validation/public";

type Values = { category: string; subject: string; description: string; name: string; email: string };

export function TicketForm({ signedIn, category }: { signedIn: boolean; category?: string }) {
  const router = useRouter();
  const [shot, setShot] = useState<{ ref: string; url: string }[]>([]);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({ defaultValues: { category: (TICKET_CATEGORIES as readonly string[]).includes(category ?? "") ? category : "", subject: "", description: "", name: "", email: "" } });
  const send = handleSubmit(async (values) => {
    const body = { ...values, attachment: shot[0]?.ref ?? "" };
    const parsed = ticketSchema.safeParse(body);
    const missing: Partial<Values> = signedIn ? {} : { ...(values.name.trim() ? {} : { name: "Tell us your name" }), ...(values.email.trim() ? {} : { email: "We need an email address to reply to you" }) };
    if (!parsed.success || Object.keys(missing).length) {
      const found = [...(parsed.success ? [] : parsed.error.issues.map((i) => [String(i.path[0]), i.message] as const)), ...Object.entries(missing)];
      found.forEach(([k, m], i) => setError(k as keyof Values, { message: m }, { shouldFocus: i === 0 }));
      return;
    }
    try {
      const r = await api<{ number: number; path: string }>("/api/tickets", { body });
      toast.success(`Ticket #${r.number} is open`);
      router.push(r.path);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) Object.entries(e.fields).forEach(([k, m]) => setError(k as keyof Values, { message: m }));
      else toast.error(messageOf(e));
    }
  });
  return (
    <form onSubmit={send} noValidate className="grid gap-6">
      {!signedIn && (
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Name" required error={errors.name?.message}><Input autoComplete="name" {...register("name")} /></Field>
          <Field label="Email address" required error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
        </div>
      )}
      <Field label="What is this about?" required error={errors.category?.message}><Select {...register("category")}><option value="" disabled>Choose a category</option>{TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
      <Field label="Subject" required error={errors.subject?.message}><Input maxLength={120} {...register("subject")} /></Field>
      <Field label="What happened?" required error={errors.description?.message} hint="Dates, names and invoice numbers help us answer faster."><Textarea rows={7} {...register("description")} /></Field>
      {signedIn ? <ImageUpload label="Screenshot (optional)" purpose="tickets" value={shot} onChange={setShot} /> : <p className="text-sm text-muted"><Link href="/signin?callbackUrl=/support" className="text-link">Sign in</Link> to attach a screenshot.</p>}
      <Button type="submit" size="lg" loading={isSubmitting} className="justify-self-start">Open ticket</Button>
    </form>
  );
}

export function TicketReply({ id, token, canAttach }: { id: string; token?: string; canAttach: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [shot, setShot] = useState<{ ref: string; url: string }[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!body.trim()) return setError("Write a message first");
    setBusy(true); setError("");
    try {
      await api(`/api/tickets/${id}/reply`, { body: { body, attachment: shot[0]?.ref ?? "", token } });
      setBody(""); setShot([]);
      router.refresh();
    } catch (err) { setError(messageOf(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={send} className="grid gap-4">
      <Field label="Your reply" error={error}><Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      {canAttach && <ImageUpload label="Screenshot (optional)" purpose="tickets" value={shot} onChange={setShot} />}
      <Button type="submit" loading={busy} className="justify-self-start">Send reply</Button>
    </form>
  );
}

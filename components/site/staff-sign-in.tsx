"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/misc";
import { staffSignIn } from "@/lib/actions/sign-in";

export function StaffSignIn({ to, startOpen, testPlayer }: { to: string; startOpen: boolean; testPlayer: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [state, action, pending] = useActionState(staffSignIn, {});
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-link">Staff: use email and password</button>;
  return (
    <form action={action} className="rise grid gap-5">
      <p className="font-semibold text-text">{testPlayer ? "Staff or test player sign in" : "Staff sign in"}</p>
      <input type="hidden" name="to" value={to} />
      {state.error && <Notice tone="danger"><span role="alert">{state.error}</span></Notice>}
      <Field label="Email address"><Input name="email" type="email" autoComplete="username" required defaultValue={state.email} /></Field>
      <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      <Button type="submit" variant="outline" loading={pending}>Sign in</Button>
    </form>
  );
}

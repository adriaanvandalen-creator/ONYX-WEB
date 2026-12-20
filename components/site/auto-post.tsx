"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

/** PayFast wants a form POST. This sends it straight away and leaves a button if that is blocked. */
export function AutoPost({ action, fields }: { action: string; fields: [string, string][] }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.requestSubmit(); }, []);
  return (
    <form ref={form} method="post" action={action}>
      {fields.map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Button type="submit" size="lg">Continue to PayFast</Button>
    </form>
  );
}

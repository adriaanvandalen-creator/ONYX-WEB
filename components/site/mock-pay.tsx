"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { api, messageOf } from "@/lib/client";

export function MockPay({ reference }: { reference: string }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const go = async (outcome: "paid" | "failed" | "cancelled") => {
    setBusy(outcome); setError("");
    try {
      const r = await api<{ next: string }>("/api/checkout/mock", { body: { reference, outcome } });
      window.location.assign(r.next);
    } catch (e) { setError(messageOf(e)); setBusy(""); }
  };
  return (
    <div className="grid gap-4">
      {error && <Notice tone="danger"><span role="alert">{error}</span></Notice>}
      <Button size="lg" loading={busy === "paid"} disabled={Boolean(busy)} onClick={() => go("paid")}>Pretend to pay</Button>
      <div className="flex flex-wrap gap-3"><Button variant="outline" loading={busy === "failed"} disabled={Boolean(busy)} onClick={() => go("failed")}>Decline the card</Button><Button variant="ghost" loading={busy === "cancelled"} disabled={Boolean(busy)} onClick={() => go("cancelled")}>Cancel payment</Button></div>
    </div>
  );
}

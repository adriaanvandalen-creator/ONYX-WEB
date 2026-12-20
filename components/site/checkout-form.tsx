"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/misc";
import { Checkbox } from "@/components/ui/toggle";
import { MIN_AGE } from "@/lib/age";
import { ApiError, api, messageOf } from "@/lib/client";
import { formatZAR } from "@/lib/format";

interface Quote { todayCents: number; recurringCents: number; discountCents: number; promo: { code: string; everyPayment: boolean } | null }

export function CheckoutForm({ packageId, priceCents, per, gateway }: { packageId: string; priceCents: number; per: string; gateway: string }) {
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<Quote>({ todayCents: priceCents, recurringCents: priceCents, discountCents: 0, promo: null });
  const [codeError, setCodeError] = useState("");
  const [checking, setChecking] = useState(false);
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    if (!code.trim()) return setCodeError("Type a code first");
    setChecking(true); setCodeError("");
    try { setQuote(await api<Quote>("/api/checkout/quote", { body: { packageId, promoCode: code } })); } catch (e) { setCodeError(e instanceof ApiError ? (e.fields.promoCode ?? e.message) : messageOf(e)); } finally { setChecking(false); }
  };
  const remove = () => { setCode(""); setQuote({ todayCents: priceCents, recurringCents: priceCents, discountCents: 0, promo: null }); };
  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!terms) return setTermsError(`Confirm that you are ${MIN_AGE} or older and accept the terms`);
    setBusy(true); setError("");
    try {
      const r = await api<{ redirectUrl: string }>("/api/checkout", { body: { packageId, promoCode: quote.promo?.code, acceptTerms: true } });
      window.location.assign(r.redirectUrl);
    } catch (err) { setError(messageOf(err)); setBusy(false); }
  };
  return (
    <form onSubmit={pay} noValidate className="grid gap-6">
      {quote.promo ? (
        <div className="pop-in flex items-center justify-between gap-4 border border-success/50 bg-success/10 px-4 py-3"><p><strong>{quote.promo.code}</strong> takes off {formatZAR(quote.discountCents)} {quote.promo.everyPayment ? "every time" : "today"}</p><button type="button" onClick={remove} className="text-link text-sm">Remove</button></div>
      ) : (
        <div className="flex items-start gap-3">
          <Field label="Promo code (optional)" error={codeError} className="flex-1"><Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void apply(); } }} autoComplete="off" autoCapitalize="characters" /></Field>
          <Button variant="outline" onClick={apply} loading={checking} className="mt-[1.65rem]">Apply</Button>
        </div>
      )}
      <dl className="grid gap-2 border-y py-5" aria-live="polite">
        <div className="flex items-baseline justify-between gap-4"><dt className="text-lg font-semibold">Pay today</dt><dd className="tabular text-[2rem] font-bold leading-none">{formatZAR(quote.todayCents)}</dd></div>
        <div className="flex items-baseline justify-between gap-4 text-muted"><dt>Then</dt><dd className="tabular">{formatZAR(quote.recurringCents)} {per}</dd></div>
      </dl>
      <div>
        <label className="flex items-start gap-3 leading-relaxed"><Checkbox checked={terms} onCheckedChange={(v) => { setTerms(v === true); setTermsError(""); }} aria-invalid={termsError ? true : undefined} className="mt-1" /><span>I am {MIN_AGE} or older and agree to the <Link href="/terms" target="_blank" className="text-link">terms</Link> and <Link href="/refunds" target="_blank" className="text-link">refund policy</Link>, and to being charged {formatZAR(quote.recurringCents)} {per} until I cancel.</span></label>
        {termsError && <p role="alert" className="mt-2 text-sm font-medium text-danger brightness-125">{termsError}</p>}
      </div>
      {error && <Notice tone="danger"><span role="alert">{error}</span></Notice>}
      <Button type="submit" size="lg" loading={busy}>Pay {formatZAR(quote.todayCents)}</Button>
      <p className="text-sm leading-relaxed text-muted">You pay on {gateway}. We never see your card number.</p>
    </form>
  );
}

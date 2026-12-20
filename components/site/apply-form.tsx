"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { useMotion } from "@/components/motion/motion-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/toggle";
import { MIN_AGE } from "@/lib/age";
import { ApiError, api, messageOf } from "@/lib/client";
import { cn } from "@/lib/utils";
import { QUESTION_LABELS, SCENARIOS, applicationSteps } from "@/lib/validation/public";

const FIELDS = [
  ["discord", "age", "timezone", "foundUs"],
  ["previousServers", "hours", "characters"],
  ["rp", "metagaming", "powergaming", "failRp", "nvl", "vdmRdm"],
  ["scenario1", "scenario2"],
  ["characterName", "backstory"],
  ["rulesAgreed"],
] as const;
type Name = Exclude<(typeof FIELDS)[number][number], "rulesAgreed">;
type Values = Record<Name, string> & { rulesAgreed: boolean };

const STEPS = [
  ["About you", "The basics, so staff know who they are talking to."],
  ["Experience", "New to roleplay? Say so. Everyone starts somewhere."],
  ["Knowledge", "Explain each term in your own words. Copied answers are easy to spot."],
  ["Scenarios", "There is no single right answer. Show us how you think in character."],
  ["Your character", "Who are they, and why are they in the city?"],
  ["Check and send", "Read through your answers before they go to staff."],
] as const;
const HINTS: Partial<Record<Name, string>> = { age: `You must be ${MIN_AGE} or older.`, foundUs: "A friend, TikTok, a stream, anything.", previousServers: "Write none if this is your first.", hours: "A rough guess is fine.", backstory: "At least 150 words." };
const LONG = new Set<Name>(["previousServers", "characters", "rp", "metagaming", "powergaming", "failRp", "nvl", "vdmRdm", "scenario1", "scenario2", "backstory"]);
const ROWS: Partial<Record<Name, number>> = { scenario1: 7, scenario2: 7, backstory: 12 };
const EMPTY = Object.fromEntries(FIELDS.flat().map((f) => [f, f === "rulesAgreed" ? false : ""])) as unknown as Values;
const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function ApplyForm({ userId, initial, discordTag }: { userId: string; initial?: Partial<Values>; discordTag: string }) {
  const router = useRouter();
  const { scrollTo } = useMotion();
  const KEY = `onyx.apply.${userId}`;
  const top = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [dir, setDir] = useState(1);
  const [saved, setSaved] = useState(false);
  const [restored, setRestored] = useState(false);
  const form = useForm<Values>({ defaultValues: { ...EMPTY, discord: discordTag, timezone: "South Africa (UTC+2)", ...initial, rulesAgreed: false } });
  const { register, formState: { errors, isSubmitting }, setError, clearErrors, getValues, watch } = form;

  // Bring back a draft, then keep saving. Closing the tab never loses more than the last second.
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) ?? "null") as { values: Values; step: number } | null;
      if (d?.values) {
        form.reset({ ...EMPTY, ...d.values, rulesAgreed: false });
        const s = Math.min(5, Math.max(0, d.step | 0));
        setStep(s); setReached(s); setRestored(true);
      }
    } catch { /* A broken draft is ignored. */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    let t = 0;
    const sub = watch((values) => {
      window.clearTimeout(t);
      setSaved(false);
      t = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ values, step })); setSaved(true); } catch { /* Storage is full or blocked. */ } }, 600);
    });
    return () => { sub.unsubscribe(); window.clearTimeout(t); };
  }, [watch, KEY, step]);

  const check = (s: number) => {
    const r = applicationSteps[s].safeParse(getValues());
    clearErrors(FIELDS[s] as unknown as FieldPath<Values>[]);
    if (r.success) return true;
    r.error.issues.forEach((issue, i) => setError(issue.path[0] as FieldPath<Values>, { message: issue.message }, { shouldFocus: i === 0 }));
    return false;
  };
  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    setReached((r) => Math.max(r, to));
    try { localStorage.setItem(KEY, JSON.stringify({ values: getValues(), step: to })); } catch { /* Same as above. */ }
    if (top.current) scrollTo(top.current, { offset: -120 });
  };
  const submit = form.handleSubmit(async (values) => {
    if (step < 5) { if (check(step)) go(step + 1); return; }
    for (let s = 0; s < 6; s++) if (!check(s)) { if (s !== step) go(s); return; }
    try {
      await api("/api/applications", { body: values });
      localStorage.removeItem(KEY);
      toast.success("Application sent. Good luck.");
      router.refresh();
      window.scrollTo(0, 0);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) {
        const first = Object.keys(e.fields)[0];
        const at = FIELDS.findIndex((f) => (f as readonly string[]).includes(first));
        if (at >= 0 && at !== step) go(at);
        Object.entries(e.fields).forEach(([k, m]) => setError(k as FieldPath<Values>, { message: m }));
      } else toast.error(messageOf(e));
    }
  });

  const values = watch();
  const words = useMemo(() => countWords(values.backstory ?? ""), [values.backstory]);
  return (
    <div ref={top} className="grid gap-x-16 gap-y-8 lg:grid-cols-[240px_1fr]">
      <nav aria-label="Application steps" className="lg:sticky lg:top-32 lg:self-start">
        <div className="relative h-1 bg-chrome-1/15 lg:hidden"><span className="absolute inset-0 origin-left bg-chrome-1 transition-transform duration-500 ease-enter" style={{ transform: `scaleX(${(step + 1) / 6})` }} /></div>
        <p className="mt-3 text-muted lg:hidden">Step {step + 1} of 6</p>
        <ol className="relative hidden lg:block">
          <span aria-hidden className="absolute bottom-0 left-0 top-0 w-0.5 bg-chrome-1/15" />
          <span aria-hidden className="absolute bottom-0 left-0 top-0 w-0.5 origin-top bg-chrome-1 transition-transform duration-500 ease-enter" style={{ transform: `scaleY(${(step + 1) / 6})` }} />
          {STEPS.map(([name], i) => (
            <li key={name}><button type="button" disabled={i > reached} aria-current={i === step ? "step" : undefined} onClick={() => (i < step || check(step)) && go(i)} className={cn("w-full py-3 pl-5 text-left text-[1.05rem] font-medium transition-colors duration-micro disabled:cursor-not-allowed", i === step ? "text-text" : i <= reached ? "text-muted hover:text-text" : "text-muted/55")}>{name}</button></li>
          ))}
        </ol>
        <p aria-live="polite" className="mt-4 min-h-6 text-sm text-muted">{saved ? "Draft saved on this device" : restored ? "We brought back your draft" : ""}</p>
      </nav>
      <form onSubmit={submit} noValidate className="min-w-0 overflow-x-clip">
        <div key={step} className="swap-in grid gap-7" style={{ "--dir": dir } as CSSProperties}>
          <div>
            <h2 className="text-[1.9rem] font-semibold leading-tight text-text">{STEPS[step][0]}</h2>
            <p className="mt-1.5 text-muted">{STEPS[step][1]}</p>
          </div>
          {step < 5 ? FIELDS[step].map((f) => {
            const name = f as Name;
            const n = name === "scenario1" ? 0 : name === "scenario2" ? 1 : -1;
            return (
              <div key={name}>
                {n >= 0 && <p className="mb-3 max-w-[68ch] border-l-2 border-chrome-1/40 pl-4 leading-relaxed text-text">{SCENARIOS[n]}</p>}
                <Field label={n >= 0 ? "What do you do?" : QUESTION_LABELS[name]} required error={errors[name]?.message} hint={name === "backstory" ? `${words} of at least 150 words` : HINTS[name]}>
                  {LONG.has(name) ? <Textarea rows={ROWS[name] ?? 4} {...register(name)} /> : <Input {...register(name)} inputMode={name === "age" || name === "hours" ? "numeric" : undefined} className={name === "age" || name === "hours" ? "max-w-40" : undefined} autoComplete="off" />}
                </Field>
              </div>
            );
          }) : (
            <>
              <dl className="grid gap-px border-y">
                {FIELDS.slice(0, 5).flatMap((group, gi) => group.map((f) => (
                  <div key={f} className="grid gap-1 border-b py-4 last:border-b-0 sm:grid-cols-[220px_1fr_auto] sm:gap-6">
                    <dt className="text-muted">{QUESTION_LABELS[f]}</dt>
                    <dd className="min-w-0 whitespace-pre-wrap break-words text-text">{String(values[f as Name] || "-")}</dd>
                    <dd><button type="button" onClick={() => go(gi)} aria-label={`Edit ${QUESTION_LABELS[f]}`} className="text-link text-sm">Edit</button></dd>
                  </div>
                )))}
              </dl>
              <div>
                <label className="flex items-start gap-3 leading-relaxed"><Checkbox checked={values.rulesAgreed} onCheckedChange={(v) => { form.setValue("rulesAgreed", v === true); clearErrors("rulesAgreed"); }} aria-invalid={errors.rulesAgreed ? true : undefined} className="mt-1" /><span>I am {MIN_AGE} or older. I have read the <Link href="/rules" target="_blank" className="text-link">city rules</Link> and will play by them.</span></label>
                {errors.rulesAgreed && <p role="alert" className="mt-2 text-sm font-medium text-danger brightness-125">{errors.rulesAgreed.message}</p>}
              </div>
            </>
          )}
        </div>
        <div className="mt-10 flex items-center justify-between gap-4 border-t pt-6">
          {step > 0 ? <Button variant="ghost" onClick={() => go(step - 1)}>Back</Button> : <span />}
          <Button type="submit" size="lg" loading={isSubmitting}>{step < 5 ? "Continue" : "Send application"}</Button>
        </div>
      </form>
    </div>
  );
}

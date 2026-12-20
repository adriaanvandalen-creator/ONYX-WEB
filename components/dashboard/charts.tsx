"use client";

import { useState, type ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMotion } from "@/components/motion/motion-provider";
import { formatMonth, formatZAR } from "@/lib/format";

const tick = { fill: "var(--onyx-muted)", fontSize: 13 };
const rands = (c: number) => (c >= 100_000 ? `R${Math.round(c / 1000) / 100}k` : `R${c / 100}`);

function Frame({ title, note, table, children }: { title: string; note: ReactNode; table: ReactNode; children: ReactNode }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="min-w-0 border bg-black p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-2"><div><h2 className="text-lg font-semibold">{title}</h2><p className="text-muted">{note}</p></div><button type="button" onClick={() => setAsTable(!asTable)} className="text-link text-[0.95rem]">{asTable ? "Show the chart" : "Show as a table"}</button></div>
      {asTable ? table : children}
    </section>
  );
}

export function RevenueChart({ months }: { months: { at: string; cents: number }[] }) {
  const { enabled } = useMotion();
  const data = months.map((m) => ({ month: formatMonth(m.at), cents: m.cents }));
  const now = months[11], last = months[10], total = months.reduce((n, m) => n + m.cents, 0);
  return (
    <Frame
      title="Income over 12 months" note={<>{formatZAR(now.cents)} so far this month, {formatZAR(last.cents)} last month. Refunds are taken off.</>}
      table={<table className="w-full max-w-md text-left"><thead className="text-sm text-muted"><tr><th scope="col" className="py-1.5 font-medium">Month</th><th scope="col" className="py-1.5 text-right font-medium">Income</th></tr></thead><tbody>{data.map((d) => <tr key={d.month} className="border-t"><td className="py-1.5">{d.month}</td><td className="tabular py-1.5 text-right">{formatZAR(d.cents)}</td></tr>)}<tr className="border-t font-semibold"><td className="py-1.5">Total</td><td className="tabular py-1.5 text-right">{formatZAR(total)}</td></tr></tbody></table>}
    >
      <div className="h-[260px]" role="img" aria-label={`Income for the last 12 months, ${formatZAR(total)} in total`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="rgb(var(--onyx-chrome-1-rgb) / 0.09)" />
            <XAxis dataKey="month" tick={tick} tickLine={false} axisLine={{ stroke: "rgb(var(--onyx-chrome-1-rgb) / 0.2)" }} minTickGap={18} />
            <YAxis tick={tick} tickLine={false} axisLine={false} width={58} tickFormatter={rands} tickCount={4} />
            <Tooltip cursor={{ stroke: "var(--onyx-muted)", strokeWidth: 1 }} content={({ active, payload, label }) => (active && payload?.length ? <div className="border bg-panel px-3 py-2 text-sm"><p className="text-muted">{label}</p><p className="tabular font-semibold">{formatZAR(Number(payload[0].value))}</p></div> : null)} />
            <Area type="monotone" dataKey="cents" stroke="var(--chart-1)" strokeWidth={2} fill="var(--chart-1)" fillOpacity={0.1} activeDot={{ r: 5, stroke: "var(--onyx-black)", strokeWidth: 2 }} isAnimationActive={enabled} animationDuration={600} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  );
}

/** The legend lists name, count and share, so colour is never the only way to tell tiers apart. */
export function TierDonut({ tiers }: { tiers: { name: string; count: number; color: string }[] }) {
  const { enabled } = useMotion();
  const total = tiers.reduce((n, t) => n + t.count, 0);
  return (
    <section className="min-w-0 border bg-black p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Subscribers per package</h2>
      {total === 0 ? <p className="mt-2 text-muted">Nobody is subscribed yet.</p> : (
        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-5">
          <div className="relative h-[180px] w-[180px] shrink-0" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={tiers} dataKey="count" nameKey="name" innerRadius={60} outerRadius={88} startAngle={90} endAngle={-270} stroke="var(--onyx-black)" strokeWidth={tiers.length > 1 ? 2 : 0} isAnimationActive={enabled} animationDuration={600}>{tiers.map((t) => <Cell key={t.name} fill={t.color} />)}</Pie>
                <Tooltip content={({ active, payload }) => (active && payload?.length ? <div className="border bg-panel px-3 py-2 text-sm"><p className="text-muted">{payload[0].name}</p><p className="font-semibold">{String(payload[0].value)} of {total}</p></div> : null)} />
              </PieChart>
            </ResponsiveContainer>
            <p className="pointer-events-none absolute inset-0 grid place-content-center text-center"><span className="text-[2rem] font-bold leading-none">{total}</span><span className="text-sm text-muted">active</span></p>
          </div>
          <table className="min-w-[11rem] flex-1 text-left">
            <caption className="sr-only">Active subscribers per package</caption>
            <tbody>{tiers.map((t) => <tr key={t.name} className="border-t first:border-t-0"><th scope="row" className="py-2 font-medium"><span className="mr-2.5 inline-block h-3 w-3" style={{ background: t.color }} aria-hidden />{t.name}</th><td className="tabular py-2 text-right font-semibold">{t.count}</td><td className="tabular w-14 py-2 text-right text-muted">{Math.round((t.count / total) * 100)}%</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

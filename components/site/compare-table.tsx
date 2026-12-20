import { Check, Minus } from "lucide-react";
import Link from "next/link";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import type { PublicPackage } from "@/lib/data/public";
import { INTERVAL_LABEL, formatZAR } from "@/lib/format";

type Cell = string | boolean;

/** Every difference between the tiers, worked out from the packages themselves. */
function rows(packages: PublicPackage[]): [string, Cell[]][] {
  // Walk-in access already has its own row.
  const perks = [...new Set(packages.flatMap((p) => p.perks.map((k) => k.label)))].filter((l) => !/walk-in mlo/i.test(l));
  return [
    ["Car requests a month", packages.map((p) => (p.carsPerMonth ? String(p.carsPerMonth) : false))],
    ["Walk-in MLO", packages.map((p) => p.walkInMlo)],
    ...perks.map((label): [string, Cell[]] => [label, packages.map((p) => p.perks.some((k) => k.label === label))]),
  ];
}
const Mark = ({ value }: { value: Cell }) =>
  typeof value === "string" ? <span className="tabular text-lg font-semibold text-text">{value}</span>
  : value ? <><Check aria-hidden className="inline h-5 w-5 text-text" strokeWidth={2.5} /><span className="sr-only">Included</span></>
  : <><Minus aria-hidden className="inline h-5 w-5 text-muted/60" /><span className="sr-only">Not included</span></>;

export function CompareTable({ packages }: { packages: PublicPackage[] }) {
  const data = rows(packages);
  return (
    <>
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Packages compared</caption>
          <thead>
            <tr className="align-bottom">
              <td className="w-[34%]" />
              {packages.map((p) => (
                <th key={p.id} scope="col" className="px-4 pb-5 font-normal">
                  <span className="display block text-[1.9rem] text-chrome-1">{p.name}</span>
                  <span className="tabular mt-1 block font-semibold text-text">{formatZAR(p.priceCents)}</span>
                  <span className="block text-sm text-muted">{INTERVAL_LABEL[p.interval]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(([label, cells]) => (
              <tr key={label} className="border-t transition-colors duration-micro hover:bg-chrome-1/[0.04]">
                <th scope="row" className="py-3.5 pr-4 font-medium text-text/90">{label}</th>
                {cells.map((c, i) => <td key={i} className="px-4 py-3.5"><Mark value={c} /></td>)}
              </tr>
            ))}
            <tr className="border-t">
              <td />
              {packages.map((p) => <td key={p.id} className="px-4 pt-5">{p.soldOut ? <span className="text-muted">Sold out</span> : <Link href={`/checkout/${p.slug}`} className="text-link">Choose {p.name}</Link>}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <Accordion type="single" collapsible className="border-t md:hidden">
        {packages.map((p, i) => (
          <AccordionItem key={p.id} value={p.id} title={<span className="flex items-baseline justify-between gap-4"><span>{p.name}</span><span className="tabular text-base font-medium text-muted">{formatZAR(p.priceCents)}</span></span>}>
            <ul className="-mr-8 grid gap-2.5">
              {data.map(([label, cells]) => <li key={label} className="flex items-center justify-between gap-4"><span className={cells[i] ? "text-text" : "text-muted"}>{label}</span><Mark value={cells[i]} /></li>)}
            </ul>
          </AccordionItem>
        ))}
      </Accordion>
    </>
  );
}

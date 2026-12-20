"use client";

import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Drawer } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { formatDateTime, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSave } from "./forms";

type Status = "PENDING" | "APPROVED" | "INSTALLED" | "REJECTED";
export interface CarCard { id: string; car: string; status: Status; priority: boolean; tier: string; used: string; player: { id: string; name: string }; link: string | null; notes: string | null; images: string[]; createdAt: string; events: { id: string; status: Status; note: string | null; at: string; by: string | null }[] }

const COLUMNS: [Status, string][] = [["PENDING", "New"], ["APPROVED", "Approved"], ["INSTALLED", "In the city"], ["REJECTED", "Declined"]];
const NEXT: Record<Status, Status[]> = { PENDING: ["APPROVED", "REJECTED"], APPROVED: ["INSTALLED", "REJECTED", "PENDING"], INSTALLED: ["APPROVED"], REJECTED: ["PENDING"] };
const VERB: Record<Status, string> = { APPROVED: "Approve", INSTALLED: "Mark as installed", REJECTED: "Decline", PENDING: "Back to new" };
const EFFECT: Record<Status, string> = { APPROVED: "The player hears that the car is approved and on its way.", INSTALLED: "The player hears that the car is in the city.", REJECTED: "The player gets the request back for this month and sees your reason.", PENDING: "The request goes back to the first column." };

function MoveDialog({ card, to, onClose }: { card: CarCard; to: Status | null; onClose: (moved: boolean) => void }) {
  const [note, setNote] = useState("");
  const { save, errors } = useSave();
  return (
    <ConfirmDialog
      open={to !== null} onOpenChange={(o) => { if (!o) { setNote(""); onClose(false); } }} danger={to === "REJECTED"} title={to ? `${VERB[to]}: ${card.car}` : ""} description={to ? EFFECT[to] : ""} confirmLabel={to ? VERB[to] : ""}
      onConfirm={async () => { if ((await save(`/api/dashboard/car-requests/${card.id}`, { body: { status: to, note }, done: `${card.car} moved` })) === false) return false; onClose(true); }}
    >
      <Field label={to === "REJECTED" ? "Why?" : "Message to the player (optional)"} required={to === "REJECTED"} error={errors.note}><Textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </ConfirmDialog>
  );
}

export function CarDrawer({ card, trigger }: { card: CarCard; trigger?: React.ReactNode }) {
  const [to, setTo] = useState<Status | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Drawer open={open} onOpenChange={setOpen} title={card.car} trigger={trigger ?? <Button size="sm" variant="outline">Open</Button>}>
        <div className="grid gap-7">
          <div className="flex flex-wrap items-center gap-3"><StatusBadge status={card.status} />{card.priority && <Badge tone="gold">Priority</Badge>}</div>
          <dl className="grid grid-cols-[9rem_1fr] gap-y-2.5"><dt className="text-muted">Player</dt><dd><Link href={`/dashboard/players/${card.player.id}`} className="text-link">{card.player.name}</Link></dd><dt className="text-muted">Package</dt><dd>{card.tier}</dd><dt className="text-muted">Used this month</dt><dd>{card.used}</dd>{card.link && <><dt className="text-muted">Model page</dt><dd className="min-w-0"><a href={card.link} target="_blank" rel="noopener noreferrer nofollow" className="text-link break-all">{card.link}</a></dd></>}</dl>
          {card.notes && <p className="whitespace-pre-wrap border-l-2 border-chrome-1/30 pl-4">{card.notes}</p>}
          {card.images.length > 0 && <div className="grid grid-cols-2 gap-2">{card.images.map((src, i) => <a key={src} href={src} target="_blank" rel="noreferrer" className="relative aspect-video overflow-hidden bg-void"><Image src={src} alt={`${card.car}, picture ${i + 1}`} fill sizes="280px" className="object-cover" /></a>)}</div>}
          <div className="flex flex-wrap gap-2.5">{NEXT[card.status].map((s, i) => <Button key={s} variant={s === "REJECTED" ? "danger" : i === 0 ? "primary" : "outline"} onClick={() => setTo(s)}>{VERB[s]}</Button>)}</div>
          <div><h3 className="font-semibold">History</h3><ul className="mt-2">{card.events.map((e) => <li key={e.id} className="border-t py-2.5"><p><StatusBadge status={e.status} /> <span className="ml-2 text-sm text-muted">{formatDateTime(e.at)}{e.by && `, ${e.by}`}</span></p>{e.note && <p className="mt-1.5">{e.note}</p>}</li>)}</ul></div>
        </div>
      </Drawer>
      <MoveDialog card={card} to={to} onClose={(moved) => { setTo(null); if (moved) setOpen(false); }} />
    </>
  );
}

function Card({ card }: { card: CarCard }) {
  const { listeners, setNodeRef, transform, isDragging } = useDraggable({ id: card.id });
  // React also passes events from the open drawer up to this card. Only presses on the card itself may drag it.
  const own = Object.fromEntries(Object.entries(listeners ?? {}).map(([k, fn]) => [k, (e: React.SyntheticEvent) => { if (e.currentTarget.contains(e.target as Node)) fn(e); }]));
  return (
    <div ref={setNodeRef} {...own} style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined} className={cn("cursor-grab border bg-panel", isDragging && "relative z-20 cursor-grabbing border-violet shadow-2xl shadow-void")}>
      <CarDrawer card={card} trigger={
        <button type="button" className="block w-full p-4 text-left">
          <span className="flex items-start justify-between gap-3"><span className="min-w-0 break-words font-semibold">{card.car}</span>{card.priority && <Badge tone="gold">Priority</Badge>}</span>
          <span className="mt-1.5 block text-[0.95rem] text-muted">{card.player.name}, {card.tier}</span>
          <span className="block text-[0.95rem] text-muted" suppressHydrationWarning>{timeAgo(card.createdAt)}</span>
        </button>
      } />
    </div>
  );
}

function Column({ status, label, cards, count, active, more }: { status: Status; label: string; cards: CarCard[]; count: number; active: CarCard | null; more: string }) {
  const can = active ? NEXT[active.status].includes(status) : false;
  const { setNodeRef, isOver } = useDroppable({ id: status, disabled: !can });
  return (
    <section ref={setNodeRef} aria-label={label} className={cn("flex min-h-[18rem] flex-col border bg-black transition-colors duration-micro", can && "border-chrome-1/40", isOver && "border-violet bg-violet/10", active && !can && active.status !== status && "opacity-45")}>
      <h2 className="flex items-baseline justify-between border-b px-4 py-3 font-semibold">{label}<span className="tabular text-muted">{count}</span></h2>
      <div className="grid content-start gap-2 p-2.5">{cards.map((c) => <Card key={c.id} card={c} />)}{cards.length === 0 && <p className="px-2 py-4 text-muted">{can ? "Drop it here" : "Empty"}</p>}{count > cards.length && <Link href={more} className="px-2 py-2 text-link">See all {count}</Link>}</div>
    </section>
  );
}

/** Drag a card to its next step, or open it and use the buttons. Both ask before the player is told. */
export function CarBoard({ cards, counts }: { cards: CarCard[]; counts: Record<Status, number> }) {
  const id = useId();
  const [active, setActive] = useState<CarCard | null>(null);
  const [move, setMove] = useState<{ card: CarCard; to: Status } | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const end = ({ over }: DragEndEvent) => { if (over && active && NEXT[active.status].includes(over.id as Status)) setMove({ card: active, to: over.id as Status }); setActive(null); };
  return (
    <DndContext id={id} sensors={sensors} onDragStart={(e) => setActive(cards.find((c) => c.id === e.active.id) ?? null)} onDragEnd={end} onDragCancel={() => setActive(null)}>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{COLUMNS.map(([s, label]) => <Column key={s} status={s} label={label} cards={cards.filter((c) => c.status === s)} count={counts[s]} active={active} more={`/dashboard/car-requests?view=table&status=${s}`} />)}</div>
      {move && <MoveDialog card={move.card} to={move.to} onClose={() => setMove(null)} />}
    </DndContext>
  );
}

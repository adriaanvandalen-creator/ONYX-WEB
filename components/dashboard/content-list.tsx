"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useMotion } from "@/components/motion/motion-provider";
import { cn } from "@/lib/utils";
import { EditDrawer, RemoveButton, useSave, type FieldDef, type FormValues } from "./forms";

export interface ContentItem { id: string; title: string; note?: string; badge?: string; image?: string | null; values?: FormValues; children?: ReactNode }
interface Props {
  items: ContentItem[];
  /** Saving endpoint. Items are saved at `${url}/${id}` and ordered at `${url}/order`. */
  url: string; orderUrl?: string;
  noun: string; fields?: FieldDef[]; defaults?: FormValues; addLabel?: string; empty?: string;
  grid?: boolean; photo?: boolean;
}

function Row({ item, grid, photo, children }: { item: ContentItem; grid?: boolean; photo?: boolean; children: ReactNode }) {
  const { enabled } = useMotion();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const handle = <button ref={setActivatorNodeRef} type="button" {...attributes} {...listeners} aria-label={`Move ${item.title}`} className="grid h-10 w-9 shrink-0 cursor-grab touch-none place-items-center text-muted hover:text-text active:cursor-grabbing"><GripVertical className="h-5 w-5" aria-hidden /></button>;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition: enabled ? transition : undefined }} className={cn("min-w-0 border bg-black", isDragging && "relative z-10 border-violet bg-panel shadow-2xl shadow-void")}>
      {grid && item.image && <div className="relative aspect-[3/2] bg-panel"><Image src={item.image} alt="" fill sizes="320px" className="object-cover" /></div>}
      <div className="flex items-center gap-3 py-3 pl-1.5 pr-3">
        {handle}
        {!grid && photo && (item.image ? <Image src={item.image} alt="" width={72} height={48} className="h-12 w-[4.5rem] shrink-0 object-cover" /> : <span className="h-12 w-[4.5rem] shrink-0 bg-panel" />)}
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">{item.title}{item.badge && <span className="ml-2.5 text-sm font-normal text-gold">{item.badge}</span>}</p>{item.note && <p className="truncate text-[0.95rem] text-muted">{item.note}</p>}</div>
        <div className="flex shrink-0 items-center gap-1">{children}</div>
      </div>
      {item.children && <div className="border-t px-4 pb-5 pt-4">{item.children}</div>}
    </li>
  );
}

/** A list staff can add to, edit, delete and drag into order. Works with the keyboard too. */
export function ContentList({ items, url, orderUrl = `${url}/order`, noun, fields, defaults = {}, addLabel, empty, grid, photo }: Props) {
  const id = useId();
  const [rows, setRows] = useState(items);
  useEffect(() => setRows(items), [items]);
  const { save } = useSave();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const drop = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const before = rows, next = arrayMove(rows, rows.findIndex((r) => r.id === active.id), rows.findIndex((r) => r.id === over.id));
    setRows(next);
    if ((await save(orderUrl, { method: "PUT", body: { ids: next.map((r) => r.id) }, done: "Order saved" })) === false) setRows(before);
  };
  return (
    <div>
      {addLabel && fields && <div className="mb-4"><EditDrawer button={{ label: addLabel, size: "sm" }} title={addLabel} fields={fields} values={defaults} url={url} done={`${noun} added`} submit={addLabel} /></div>}
      {rows.length === 0 ? <p className="border border-dashed border-chrome-1/20 px-5 py-8 text-muted">{empty ?? "Nothing here yet."}</p> : (
        <DndContext id={id} sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
          <SortableContext items={rows} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
            <ul className={grid ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-4" : "grid grid-cols-[minmax(0,1fr)] gap-2"}>
              {rows.map((r) => (
                <Row key={r.id} item={r} grid={grid} photo={photo}>
                  {fields && r.values && <EditDrawer button={{ label: "Edit", size: "sm" }} title={`Edit ${r.title}`} fields={fields} values={r.values} url={`${url}/${r.id}`} method="PATCH" done={`${noun} saved`} />}
                  {fields && <RemoveButton url={`${url}/${r.id}`} what={r.title} done={`${noun} deleted`} />}
                </Row>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

"use client";

import { Ban, Copy, Pencil, Settings } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CountUp } from "@/components/motion/count-up";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { Marquee } from "@/components/motion/marquee";
import { MotionToggle } from "@/components/motion/motion-toggle";
import { Reveal } from "@/components/motion/reveal";
import { SplitText } from "@/components/motion/split-text";
import { TiltCard } from "@/components/motion/tilt-card";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { ConfirmDialog, Dialog, Drawer } from "@/components/ui/dialog";
import { ImageUpload } from "@/components/ui/image-upload";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Menu, MenuItem, MenuSeparator, Tooltip } from "@/components/ui/menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox, Switch } from "@/components/ui/toggle";

export function ButtonDemo() {
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-3">{(["primary", "light", "outline", "ghost", "danger", "gold"] as const).map((v) => <Button key={v} variant={v}>{v[0].toUpperCase() + v.slice(1)}</Button>)}</div>
      <div className="flex flex-wrap items-center gap-3"><Button size="sm">Small</Button><Button>Medium</Button><Button size="lg">Large</Button><Button size="icon" variant="outline" aria-label="Settings"><Settings className="h-5 w-5" aria-hidden /></Button><Button disabled>Disabled</Button><Button loading={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 1800); }}>Click to load</Button><CopyButton value="102.0.0.1:30120" label="Copy address" /></div>
    </div>
  );
}

export function FormDemo() {
  const [shots, setShots] = useState<{ ref: string; url: string }[]>([]);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Field label="Character name" required hint="First name and surname."><Input placeholder="Sipho Mokoena" /></Field>
      <Field label="Email address" error="Enter an email address such as name@example.co.za"><Input defaultValue="name@" /></Field>
      <Field label="Category"><Select defaultValue="billing"><option value="billing">Billing</option><option value="bug">Bug</option></Select></Field>
      <Field label="Not editable"><Input disabled defaultValue="ONYX-INV-000001" /></Field>
      <Field label="Message" className="md:col-span-2"><Textarea rows={4} placeholder="Tell us what happened" /></Field>
      <div className="flex flex-wrap items-center gap-8"><label className="flex items-center gap-3"><Checkbox defaultChecked /> I agree</label><label className="flex items-center gap-3"><Switch defaultChecked aria-label="Email me" /> Email me</label><label className="flex items-center gap-3"><Switch disabled aria-label="Locked" /> Locked</label></div>
      <ImageUpload label="Photo" hint="Needs a signed-in account." purpose="gallery" value={shots} onChange={setShots} />
    </div>
  );
}

export function OverlayDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog title="Link your account" description="Type this in the in-game chat." trigger={<Button variant="outline">Dialog</Button>}><p className="tabular text-3xl font-semibold">/link A4K9PX</p></Dialog>
      <Drawer title="BMW M4" description="Request from Thabo" trigger={<Button variant="outline">Drawer</Button>}><p className="leading-relaxed text-text/80">Drawers hold details and forms while the list stays behind them.</p></Drawer>
      <ConfirmDialog title="Delete this package?" description="This cannot be undone." phrase="DELETE" confirmLabel="Delete package" trigger={<Button variant="danger">Confirmation</Button>} onConfirm={() => { toast.success("This is only an example. Nothing was deleted."); }} />
      <Menu trigger={<Button variant="outline">Menu</Button>}><MenuItem><Pencil className="h-4 w-4" aria-hidden /> Edit</MenuItem><MenuItem><Copy className="h-4 w-4" aria-hidden /> Duplicate</MenuItem><MenuSeparator /><MenuItem danger><Ban className="h-4 w-4" aria-hidden /> Ban</MenuItem></Menu>
      <Tooltip label="Short help on hover or focus"><Button variant="outline">Tooltip</Button></Tooltip>
      <Button variant="outline" onClick={() => toast.success("Settings saved")}>Message</Button>
      <Button variant="outline" onClick={() => toast.error("The card was declined")}>Error message</Button>
    </div>
  );
}

export function TabsDemo() {
  return (
    <div className="grid gap-12 md:grid-cols-2">
      <Tabs defaultValue="cars"><TabsList aria-label="Example tabs"><TabsTrigger value="cars">Cars</TabsTrigger><TabsTrigger value="billing">Billing</TabsTrigger></TabsList><TabsContent value="cars">Your requests for this month.</TabsContent><TabsContent value="billing">Your invoices.</TabsContent></Tabs>
      <Accordion type="single" collapsible className="border-t"><AccordionItem value="a" title="Can I cancel at any time?">Yes. Your perks stay on until the end of the month you paid for.</AccordionItem><AccordionItem value="b" title="When do car requests reset?">Every month, on the day you first subscribed.</AccordionItem></Accordion>
    </div>
  );
}

export function MotionDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
      <div className="flex flex-wrap items-center gap-6"><Button variant="outline" onClick={() => setRun((r) => r + 1)}>Play again</Button><MotionToggle className="text-link" /></div>
      <div key={run} className="grid gap-10 md:grid-cols-3">
        <div><p className="mb-2 text-muted">Split text</p><SplitText text="Be royal" as="p" auto className="display text-5xl text-chrome-1" /></div>
        <div><p className="mb-2 text-muted">Count up</p><CountUp value={340} suffix="+" className="tabular text-5xl font-semibold" /></div>
        <div><p className="mb-2 text-muted">Reveal</p><Reveal><p className="text-xl">Rises once when it scrolls into view.</p></Reveal></div>
      </div>
      <div className="grid items-center gap-10 md:grid-cols-2"><TiltCard className="cut p-8">Tilt card. Move the mouse over it.</TiltCard><MagneticButton><Button size="lg">Magnetic button</Button></MagneticButton></div>
      <Marquee seconds={30}>{["Cars", "Houses", "Braais", "Gangs", "Police", "Paramedics", "Panel beaters"].map((w) => <span key={w} className="display text-4xl text-chrome-1/70">{w}</span>)}</Marquee>
    </div>
  );
}

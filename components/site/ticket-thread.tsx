import Image from "next/image";
import { formatDateTime } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

export interface ThreadMessage { id: string; authorName: string; fromStaff: boolean; internal?: boolean; body: string; attachmentUrl: string | null; createdAt: Date }

export function TicketThread({ messages }: { messages: ThreadMessage[] }) {
  return (
    <ol className="grid gap-4">
      {messages.map((m) => {
        const shot = mediaUrl(m.attachmentUrl);
        return (
          <li key={m.id} className={cn("border px-5 py-4", m.internal ? "border-gold/40 bg-gold/10" : m.fromStaff ? "bg-panel" : "bg-black")}>
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm"><span className="font-semibold text-text">{m.authorName}{m.internal ? <span className="font-normal text-gold"> (internal note)</span> : m.fromStaff && <span className="font-normal text-muted"> (staff)</span>}</span><time dateTime={m.createdAt.toISOString()} className="text-muted">{formatDateTime(m.createdAt)}</time></p>
            <p className="mt-2 whitespace-pre-wrap break-words leading-relaxed text-text/90">{m.body}</p>
            {shot && <a href={shot} target="_blank" rel="noreferrer" className="relative mt-4 block aspect-video w-full max-w-sm overflow-hidden bg-void"><Image src={shot} alt={`Screenshot from ${m.authorName}`} fill sizes="384px" className="object-contain" /></a>}
          </li>
        );
      })}
    </ol>
  );
}

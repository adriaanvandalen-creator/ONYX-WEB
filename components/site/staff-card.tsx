import Image from "next/image";
import type { StaffCardData } from "@/lib/data/public";
import { cn, initials } from "@/lib/utils";
import { BrandIcon } from "./icons";

/** Black and white until hovered, then full colour: two prints, one fading over the other. Without a portrait it shows initials, never a stock face. */
export function StaffCard({ member, lead }: { member: StaffCardData; lead?: boolean }) {
  return (
    <article className={cn("staff-card w-[min(78vw,300px)]", lead && "w-[min(78vw,340px)]")}>
      <div className="relative aspect-[4/5] overflow-hidden bg-panel">
        {member.avatar ? (
          <>
            <Image src={member.avatar} alt={`${member.name}, ${member.roleTitle}`} fill sizes="340px" className="object-cover" />
            <Image src={member.avatar} alt="" aria-hidden fill sizes="340px" className="staff-mono object-cover" />
          </>
        ) : (
          <span aria-hidden className="grid h-full place-items-center font-display text-8xl text-chrome-1/25">{initials(member.name)}</span>
        )}
      </div>
      <h3 className="mt-4 text-2xl font-semibold text-text">{member.name}</h3>
      <p className="text-muted">{member.roleTitle}</p>
      {member.bio && <p className="mt-3 leading-relaxed text-text/75">{member.bio}</p>}
      {member.discordTag && <p className="mt-3 flex items-center gap-2 text-text/90"><BrandIcon name="discord" className="h-4 w-4" />{member.discordTag}</p>}
    </article>
  );
}

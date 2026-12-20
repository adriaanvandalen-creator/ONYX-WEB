"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { useInViewOnce } from "./in-view";

interface SplitTextProps {
  text: string;
  id?: string;
  by?: "char" | "word";
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  delay?: number;
  step?: number;
  /** Play on load through CSS alone, before hydration. Use above the fold. */
  auto?: boolean;
}

/** Heading whose letters or words slide up from behind their own baseline. Screen readers get the plain string. */
export function SplitText({ text, id, by = "char", as: Tag = "h2", className, delay = 0, step, auto }: SplitTextProps) {
  const ref = useInViewOnce<HTMLHeadingElement>();
  const words = text.split(" ");
  let index = 0;
  return (
    <Tag
      ref={auto ? undefined : (ref as never)}
      data-auto={auto ? "" : undefined}
      id={id}
      aria-label={text}
      className={cn(className)}
      style={{ "--delay": `${delay}ms`, "--step": `${step ?? (by === "word" ? 80 : 45)}ms` } as CSSProperties}
    >
      {words.map((word, w) => [
        w > 0 && <span key={`s${w}`} aria-hidden> </span>,
        <span key={w} aria-hidden className="split">
          {(by === "word" ? [word] : [...word]).map((unit, u) => (
            <span key={u} className="split-unit inline-block" style={{ "--i": index++ } as CSSProperties}>{unit}</span>
          ))}
        </span>,
      ])}
    </Tag>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Mounts decorative children only when they are about to be seen. */
export function LazyMount({ children, margin = "400px", className }: { children: ReactNode; margin?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [margin]);
  return <div ref={ref} className={className}>{near && children}</div>;
}

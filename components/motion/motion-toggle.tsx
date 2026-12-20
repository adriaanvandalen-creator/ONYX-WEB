"use client";

import { useMotion } from "./motion-provider";

/** Lets a visitor turn the animations on or off, whatever their system setting says. */
export function MotionToggle({ className }: { className?: string }) {
  const { enabled, setPreference } = useMotion();
  return <button type="button" onClick={() => setPreference(!enabled)} className={className}>{enabled ? "Turn animations off" : "Turn animations on"}</button>;
}

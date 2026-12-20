/** Ring meter for one ratio against a limit. The number in the middle carries the value, so colour is never the only cue. */
export function RingMeter({ value, max, label, size = 148 }: { value: number; max: number; label: string; size?: number }) {
  const share = max > 0 ? Math.min(1, value / max) : 0;
  const R = 42;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${value} of ${max} ${label}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgb(var(--onyx-violet-rgb) / 0.2)" strokeWidth="7" />
        {share > 0 && <circle cx="50" cy="50" r={R} fill="none" stroke="var(--onyx-violet)" strokeWidth="7" pathLength={1} strokeDasharray={`${share} 1`} className="meter-fill" />}
      </svg>
      <span className="relative text-center" aria-hidden><span className="block text-[2.4rem] font-bold leading-none text-text">{value}</span><span className="text-sm text-muted">of {max} left</span></span>
    </div>
  );
}

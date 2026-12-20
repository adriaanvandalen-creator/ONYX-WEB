import { Award, BadgeCheck, Building2, Calendar, Car, CircleDollarSign, Crown, Flame, Gem, Home, MessageCircle, Shield, Siren, Star, Swords, Truck, Users, Wrench, Zap, type LucideIcon, type LucideProps } from "lucide-react";

/** Icons staff can pick in the dashboard, by stored name. */
export const ICONS: Record<string, LucideIcon> = {
  gem: Gem, crown: Crown, shield: Shield, zap: Zap, badge: BadgeCheck, calendar: Calendar, home: Home, car: Car, message: MessageCircle,
  building: Building2, siren: Siren, swords: Swords, truck: Truck, coins: CircleDollarSign, flame: Flame, star: Star, users: Users, wrench: Wrench, award: Award,
};
export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = ICONS[name] ?? Gem;
  return <C aria-hidden {...props} />;
}

const P = {
  discord: "M19.27 5.33A17.3 17.3 0 0 0 14.97 4l-.2.42a16 16 0 0 1 3.8 1.23 15.9 15.9 0 0 0-13.14 0 14 14 0 0 1 3.83-1.23L9.03 4a17.2 17.2 0 0 0-4.31 1.34C2 9.37 1.27 13.3 1.63 17.16a17.4 17.4 0 0 0 5.28 2.67l1.07-1.74a11 11 0 0 1-1.8-.87l.45-.34a12.4 12.4 0 0 0 10.74 0l.45.34q-.87.5-1.8.87l1.07 1.74a17.3 17.3 0 0 0 5.28-2.67c.43-4.48-.73-8.37-3.1-11.83M8.68 14.8c-1.04 0-1.89-.95-1.89-2.12s.83-2.12 1.89-2.12 1.9.96 1.88 2.12c0 1.17-.83 2.12-1.88 2.12m6.64 0c-1.04 0-1.89-.95-1.89-2.12s.83-2.12 1.89-2.12 1.9.96 1.88 2.12c0 1.17-.83 2.12-1.88 2.12",
  youtube: "M23 12s0-3.6-.46-5.33a2.8 2.8 0 0 0-1.95-1.96C18.88 4.25 12 4.25 12 4.25s-6.88 0-8.59.46c-.94.25-1.68 1-1.95 1.96C1 8.4 1 12 1 12s0 3.6.46 5.33c.27.96 1.01 1.7 1.95 1.96 1.71.46 8.59.46 8.59.46s6.88 0 8.59-.46a2.8 2.8 0 0 0 1.95-1.96C23 15.6 23 12 23 12M9.75 15.27V8.73L15.5 12z",
  tiktok: "M16.5 2h-3.3v13.3a2.8 2.8 0 1 1-2.8-2.8q.4 0 .8.1V9.2a6.2 6.2 0 1 0 5.3 6.1V8.6a7.6 7.6 0 0 0 4.5 1.5V6.8a4.5 4.5 0 0 1-4.5-4.8",
  instagram: "M12 4.6c2.4 0 2.7 0 3.65.05 2.43.11 3.57 1.26 3.68 3.68.05.95.05 1.24.05 3.65s0 2.7-.05 3.65c-.11 2.42-1.25 3.57-3.68 3.68-.95.05-1.24.05-3.65.05s-2.7 0-3.65-.05c-2.44-.11-3.57-1.26-3.68-3.68C4.62 14.68 4.6 14.4 4.6 12s.02-2.7.07-3.65C4.78 5.93 5.9 4.78 8.35 4.67 9.3 4.62 9.6 4.6 12 4.6M12 3c-2.44 0-2.75.01-3.71.05-3.27.15-5.09 1.97-5.24 5.24C3.01 9.25 3 9.56 3 12s.01 2.75.05 3.71c.15 3.27 1.97 5.09 5.24 5.24.96.04 1.27.05 3.71.05s2.75-.01 3.71-.05c3.27-.15 5.09-1.97 5.24-5.24.04-.96.05-1.27.05-3.71s-.01-2.75-.05-3.71c-.15-3.27-1.97-5.09-5.24-5.24C14.75 3.01 14.44 3 12 3m0 4.38a4.62 4.62 0 1 0 0 9.24 4.62 4.62 0 0 0 0-9.24M12 15a3 3 0 1 1 0-6 3 3 0 0 1 0 6m4.8-8.88a1.08 1.08 0 1 0 0 2.16 1.08 1.08 0 0 0 0-2.16",
  facebook: "M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0 0 22 12",
  twitch: "M4.3 2 3 5.4v14h4.8V22h2.7l2.6-2.6H17l5-5V2zm15.9 11.5-3 3h-4.8L9.8 19v-2.6h-4V3.8h14.4zM17.2 7v5.2h-1.8V7zm-4.8 0v5.2h-1.8V7z",
} as const;
export type BrandName = keyof typeof P;
export function BrandIcon({ name, className = "h-5 w-5" }: { name: BrandName; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}><path d={P[name]} /></svg>;
}

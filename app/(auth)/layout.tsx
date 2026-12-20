import type { ReactNode } from "react";
import { Cursor } from "@/components/motion/cursor";

export const dynamic = "force-dynamic";
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}<Cursor /></>;
}

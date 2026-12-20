import type { Metadata, Viewport } from "next";
import { Anton, Barlow } from "next/font/google";
import type { ReactNode } from "react";
import { PageTransition } from "@/components/motion/page-transition";
import { motionBootScript } from "@/components/motion/boot-script";
import { SmoothScroll } from "@/components/motion/motion-provider";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

// The stand-in is in globals.css. The automatic one is a third too wide, so headings wrapped and the page jumped.
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap", adjustFontFallback: false, fallback: ["Anton Stand-in"] });
// Barlow was drawn from highway signs and number plates, which suits a city built around cars.
const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-barlow", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: "ONYX RP",
  applicationName: "ONYX RP",
};
export const viewport: Viewport = { themeColor: "#0b0b0c", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-ZA" className={`${anton.variable} ${barlow.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionBootScript }} />
      </head>
      <body>
        <SmoothScroll>{children}<PageTransition /></SmoothScroll>
        <Toaster />
      </body>
    </html>
  );
}

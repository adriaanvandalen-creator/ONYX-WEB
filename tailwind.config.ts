import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

/**
 * Colours resolve to the CSS custom properties in app/globals.css.
 * The *-rgb companions exist so Tailwind opacity modifiers (bg-violet/20) work.
 */
const token = (name: string) => `rgb(var(--onyx-${name}-rgb) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1.25rem", md: "2rem" }, screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        void: token("void"),
        black: token("black"),
        panel: token("panel"),
        purple: token("purple"),
        violet: token("violet"),
        magenta: token("magenta"),
        lilac: token("lilac"),
        gold: token("gold"),
        chrome: { 1: token("chrome-1"), 2: token("chrome-2"), 3: token("chrome-3"), 4: token("chrome-4") },
        text: token("text"),
        muted: token("muted"),
        danger: token("danger"),
        success: token("success"),
        line: "rgb(var(--onyx-chrome-1-rgb) / 0.12)",
      },
      fontFamily: {
        display: ["var(--font-anton)", "Impact", "sans-serif"],
        sans: ["var(--font-barlow)", "system-ui", "sans-serif"],
      },
      transitionTimingFunction: { onyx: "cubic-bezier(0.215, 0.61, 0.355, 1)", enter: "cubic-bezier(0.16, 1, 0.3, 1)", snap: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
      transitionDuration: { micro: "180ms", standard: "520ms", cinematic: "900ms" },
      maxWidth: { page: "1280px" },
      zIndex: { header: "50", overlay: "70", transition: "90", cursor: "95" },
      typography: {
        onyx: {
          css: {
            "--tw-prose-body": "rgb(var(--onyx-text-rgb) / 0.86)",
            "--tw-prose-headings": "var(--onyx-text)",
            "--tw-prose-lead": "var(--onyx-text)",
            "--tw-prose-links": "var(--onyx-text)",
            "--tw-prose-bold": "var(--onyx-text)",
            "--tw-prose-counters": "var(--onyx-muted)",
            "--tw-prose-bullets": "var(--onyx-muted)",
            "--tw-prose-hr": "rgb(var(--onyx-chrome-1-rgb) / 0.14)",
            "--tw-prose-quotes": "var(--onyx-text)",
            "--tw-prose-quote-borders": "var(--onyx-chrome-3)",
            "--tw-prose-captions": "var(--onyx-muted)",
            "--tw-prose-code": "var(--onyx-text)",
            "--tw-prose-th-borders": "rgb(var(--onyx-chrome-1-rgb) / 0.3)",
            "--tw-prose-td-borders": "rgb(var(--onyx-chrome-1-rgb) / 0.14)",
          },
        },
      },
    },
  },
  plugins: [typography],
};

export default config;

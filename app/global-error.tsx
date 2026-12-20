"use client";

import { PALETTE } from "@/lib/palette";

/** Last resort, when even the root layout fails. It depends on nothing, so it cannot fail too. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-ZA">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", alignContent: "center", padding: "2rem", background: PALETTE.void, color: PALETTE.text, fontFamily: "system-ui, sans-serif", lineHeight: 1.6 }}>
        <title>ONYX RP is having trouble</title>
        <h1 style={{ margin: 0, fontSize: "2.25rem", lineHeight: 1.15 }}>The website is having trouble</h1>
        <p style={{ maxWidth: "34rem" }}>It is on our side. Try again in a minute.{error.digest && ` Reference ${error.digest}`}</p>
        <button type="button" onClick={reset} style={{ justifySelf: "start", padding: "0.8rem 1.4rem", border: 0, background: PALETTE.text, color: PALETTE.void, font: "inherit", fontWeight: 600, cursor: "pointer" }}>Try again</button>
      </body>
    </html>
  );
}

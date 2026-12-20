"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Stage } from "./maintenance";

export interface ErrorProps { error: Error & { digest?: string }; reset: () => void }

/** The reference is the request ID in the server log, so staff can look up what happened. */
export function ErrorStage({ error, reset, inside }: ErrorProps & { inside?: boolean }) {
  return (
    <Stage title="Engine trouble" code={error.digest && `Reference ${error.digest}`} inside={inside}>
      <p>This page did not load. It is on our side, not yours. Try again, and if it keeps happening send us the reference above.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Button onClick={reset}>Try again</Button><Button asChild variant="outline"><Link href="/support">Tell us about it</Link></Button></div>
    </Stage>
  );
}

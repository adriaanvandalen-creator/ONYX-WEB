"use client";

import { ErrorStage, type ErrorProps } from "@/components/site/error-stage";

export default function SiteError(props: ErrorProps) {
  return <ErrorStage {...props} inside />;
}

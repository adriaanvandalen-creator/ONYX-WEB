"use client";

import { ErrorStage, type ErrorProps } from "@/components/site/error-stage";

export default function RootError(props: ErrorProps) {
  return <ErrorStage {...props} />;
}

export type ErrorCode = "BAD_REQUEST" | "VALIDATION" | "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "RATE_LIMITED" | "PAYMENT" | "UNAVAILABLE" | "INTERNAL";

const STATUS: Record<ErrorCode, number> = { BAD_REQUEST: 400, VALIDATION: 422, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404, CONFLICT: 409, RATE_LIMITED: 429, PAYMENT: 402, UNAVAILABLE: 503, INTERNAL: 500 };

/** An error whose message is safe to show to the person who triggered it. */
export class AppError extends Error {
  readonly status: number;
  constructor(readonly code: ErrorCode, message: string, readonly fields?: Record<string, string>) {
    super(message);
    this.status = STATUS[code];
  }
}

export interface ApiErrorBody { error: { code: ErrorCode; message: string; fields?: Record<string, string>; requestId?: string } }

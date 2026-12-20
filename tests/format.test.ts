import { describe, expect, it } from "vitest";
import { formatDateTime, formatZAR, fromSastInput, parseZAR, timeAgo, toSastInput } from "@/lib/format";

describe("formatZAR", () => {
  it.each([[25000, "R250.00"], [29000, "R290.00"], [50000, "R500.00"], [0, "R0.00"], [5, "R0.05"], [125050, "R1\u202f250.50"], [123456789, "R1\u202f234\u202f567.89"], [-5000, "-R50.00"]])("%i cents is %s", (cents, text) => {
    expect(formatZAR(cents)).toBe(text);
  });
});

describe("parseZAR", () => {
  it.each([["250", 25000], ["250.5", 25050], ["R1 250,50", 125050], ["R250.00", 25000], [330, 33000]])("reads %s", (input, cents) => expect(parseZAR(input)).toBe(cents));
  it.each(["", "abc", "-5", "1.234", "1,250.50", "1e5"])("refuses %j", (input) => expect(parseZAR(input)).toBeNull());
  it("reads back what formatZAR wrote", () => { for (const c of [1, 99, 25000, 1234567]) expect(parseZAR(formatZAR(c))).toBe(c); });
});

describe("South African time", () => {
  it("shows UTC moments two hours later", () => expect(formatDateTime("2026-12-31T22:30:00Z")).toBe("01 Jan 2027, 00:30"));
  it("reads a form value as local time and writes it back", () => {
    const d = fromSastInput("2027-01-01T10:00");
    expect(d.toISOString()).toBe("2027-01-01T08:00:00.000Z");
    expect(toSastInput(d)).toBe("2027-01-01T10:00");
  });
  it("describes how long ago something was", () => {
    const now = Date.parse("2026-06-15T12:00:00Z"), ago = (m: number) => timeAgo(now - m * 60_000, now);
    expect([ago(0), ago(1), ago(59), ago(60), ago(60 * 23), ago(60 * 24 * 3), ago(60 * 24 * 20)]).toEqual(["just now", "1 minute ago", "59 minutes ago", "1 hour ago", "23 hours ago", "3 days ago", "26 May 2026"]);
  });
});

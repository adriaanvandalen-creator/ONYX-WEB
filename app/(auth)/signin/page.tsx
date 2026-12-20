import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { BrandIcon } from "@/components/site/icons";
import { StaffSignIn } from "@/components/site/staff-sign-in";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { discordSignIn } from "@/lib/actions/sign-in";
import { discordLoginEnabled, testPlayerLogin } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import { safePath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in | ONYX RP", robots: { index: false } };

const PROBLEMS: Record<string, string> = {
  OAuthAccountNotLinked: "That email address already belongs to another account. Sign in the way you did before.",
  AccessDenied: "Discord did not let us sign you in. Try again and press Authorise.",
  Configuration: "Sign-in is not set up correctly on our side. Let staff know.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const [{ callbackUrl, error }, user] = await Promise.all([searchParams, getCurrentUser()]);
  // Auth.js may hand back a full address on our own site. Keep only the path.
  let path = callbackUrl ?? "";
  try { if (/^https?:/.test(path)) { const u = new URL(path); path = u.pathname + u.search; } } catch { path = ""; }
  const to = safePath(path);
  if (user) redirect(to);
  const discord = discordLoginEnabled();
  return (
    <main className="grid min-h-svh lg:grid-cols-[1.2fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block"><Image src="/photos/mustang-rain.webp" alt="A dark Mustang on a wet road at night" fill priority sizes="60vw" className="shot-in object-cover" /></div>
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Link href="/" aria-label="ONYX RP home" className="mx-auto w-full max-w-md"><Logo className="-ml-2 h-20" priority /></Link>
        <div className="m-auto w-full max-w-md py-14">
          <h1 className="display text-[clamp(2.8rem,5vw,4.2rem)] text-chrome-1">Sign in</h1>
          <p className="mt-4 text-[1.1rem] leading-relaxed text-text/85">Use Discord to apply, subscribe and request cars. We see your username, avatar and email address, never your password or messages.</p>
          {error && <Notice tone="danger" className="mt-6">{PROBLEMS[error] ?? "Something went wrong while signing you in. Try again."}</Notice>}
          {discord ? (
            <form action={discordSignIn} className="mt-8">
              <input type="hidden" name="to" value={to} />
              <Button type="submit" size="lg" className="w-full"><BrandIcon name="discord" />Continue with Discord</Button>
            </form>
          ) : <Notice tone="gold" className="mt-8">Discord sign-in is switched off until the owners add the Discord app keys. Staff can still sign in below.</Notice>}
          <div className="mt-10 border-t pt-8"><StaffSignIn to={path ? to : "/dashboard"} startOpen={!discord} testPlayer={testPlayerLogin()} /></div>
          <p className="mt-10 text-sm leading-relaxed text-muted">By signing in you agree to our <Link href="/terms" className="underline underline-offset-2 hover:text-text">terms</Link> and <Link href="/privacy" className="underline underline-offset-2 hover:text-text">privacy policy</Link>.</p>
        </div>
      </div>
    </main>
  );
}

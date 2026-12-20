"use server";

import { AuthError, type CredentialsSignin } from "next-auth";
import { signIn } from "@/lib/auth";
import { safePath } from "@/lib/utils";

export interface SignInState { error?: string; email?: string }

export async function discordSignIn(form: FormData) {
  await signIn("discord", { redirectTo: safePath(form.get("to") as string | null) });
}

export async function staffSignIn(_: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "");
  try {
    await signIn("credentials", { email, password: String(form.get("password") ?? ""), redirectTo: safePath(form.get("to") as string | null, "/dashboard") });
    return {};
  } catch (e) {
    // A successful sign-in redirects by throwing, so anything that is not an auth error goes on up.
    if (!(e instanceof AuthError)) throw e;
    const limited = (e as CredentialsSignin).code === "rate_limited";
    return { email, error: limited ? "Too many attempts. Wait five minutes and try again." : "That email and password do not match a staff account." };
  }
}

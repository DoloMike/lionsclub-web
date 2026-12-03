"use client";
import { useGoogleOAuthSignIn } from "@/components/auth/useGoogleOAuthSignIn";

export function DuesSignIn() {
  const { pending, signIn } = useGoogleOAuthSignIn();
  return <button type="button" disabled={pending} onClick={() => void signIn("/dues")} className="underline">
    {pending ? "Opening Google…" : "Sign in first"}
  </button>;
}

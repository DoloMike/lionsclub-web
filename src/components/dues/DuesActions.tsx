"use client";
import { useGoogleOAuthSignIn } from "@/components/auth/useGoogleOAuthSignIn";

export function DuesSignIn() {
  const { pending, signIn } = useGoogleOAuthSignIn();
  return <button type="button" disabled={pending} onClick={() => void signIn("/dues")} className="underline">
    {pending ? "Opening Google…" : "Sign in first"}
  </button>;
}

export function PrintDuesButton() {
  return <button type="button" onClick={() => window.print()}
    className="rounded-lg border border-border px-4 py-2 font-semibold print:hidden">Print paper form</button>;
}

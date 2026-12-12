"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { HOME_PATH } from "@/lib/routes";
import { signIn } from "@/lib/session";
import { useSignedIn } from "@/lib/useSignedIn";

const inputClass =
  "mt-1.5 block w-full rounded-md border border-rule bg-paper px-3 py-2 text-[15px] text-brand-navy placeholder:text-ink-muted focus:border-brand-blue focus:outline-2 focus:outline-offset-1 focus:outline-brand-blue/30";

// The sign-in screen. For now any email and password are accepted: there is
// no account check yet, it only brings the user into the app.
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const signedIn = useSignedIn();

  // Someone who is already signed in goes straight to the app.
  useEffect(() => {
    if (signedIn) router.replace(HOME_PATH);
  }, [signedIn, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    await signIn(email.trim());
    router.replace(HOME_PATH);
  }

  return (
    <div className="w-full max-w-sm overflow-hidden rounded-lg bg-paper shadow-sm">
      <div className="h-1.5 bg-brand-accent" aria-hidden="true" />
      <div className="px-7 py-8">
        <p className="text-sm font-semibold tracking-tight text-brand-blue">Prelegal</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-brand-navy">
          Sign in
        </h1>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Draft common legal agreements in minutes.
        </p>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-brand-navy">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-brand-navy">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-brand-purple px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-purple/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-xs leading-5 text-ink-muted">
          Preview: any email and password will sign you in.
        </p>
      </div>
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { Lock, Mail } from "lucide-react";

interface LoginFormProps {
  onSignIn: (email: string, password: string) => Promise<string | null>;
}

export function LoginForm({ onSignIn }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const err = await onSignIn(email.trim(), password);
      if (err) {
        setError(err);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col px-4 pb-8">
      <header className="-mx-4 mb-6 border-b-4 border-[var(--gold)] bg-[var(--brand)] px-4 pb-5 pt-[calc(18px+env(safe-area-inset-top))] text-[var(--on-brand)]">
        <h1 className="text-lg font-semibold">Loan Client Book</h1>
        <p className="mt-1 text-sm opacity-90">Sign in with your bank account</p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm"
      >
        <div className="mb-3">
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
          >
            Email
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]"
            />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@bank.com"
              className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] py-2 pl-10 pr-3 text-base text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
        </div>

        <div className="mb-4">
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
          >
            Password
          </label>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]"
            />
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] py-2 pl-10 pr-3 text-base text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[48px] w-full rounded-[10px] bg-[var(--brand)] px-4 py-2 text-base font-semibold text-[var(--on-brand)] disabled:opacity-60"
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>

        <p className="mt-3 text-center text-xs text-[var(--mute)]">
          Public sign-up is disabled. Contact your admin for an account.
        </p>
      </form>
    </div>
  );
}

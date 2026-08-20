"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/details";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<"password" | "magic" | "google" | "reset" | null>(null);

  function redirectUrl(path = "/auth/callback") {
    const url = new URL(path, window.location.origin);
    url.searchParams.set("next", next);
    return url.toString();
  }

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy("password");
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(null);
    if (error) {
      setError(error.message);
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function handleMagicLink() {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError("Enter your email above first.");
      return;
    }
    setBusy("magic");
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectUrl() },
    });
    setBusy(null);
    if (error) {
      setError(error.message);
      return;
    }
    setInfo(`Magic link sent to ${email.trim()} — check your inbox.`);
  }

  async function handleGoogle() {
    setError(null);
    setInfo(null);
    setBusy("google");
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectUrl() },
    });
    if (error) {
      setBusy(null);
      setError(error.message);
    }
    // On success the browser navigates away to Google, so no further state
    // update is needed here.
  }

  async function handleForgotPassword() {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError("Enter your email above first, then click “Forgot password?” again.");
      return;
    }
    setBusy("reset");
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectUrl(),
    });
    setBusy(null);
    if (error) {
      setError(error.message);
      return;
    }
    setInfo(`Password reset email sent to ${email.trim()}.`);
  }

  return (
    <main className="bg-surface text-on-surface min-h-screen flex items-center justify-center font-body-md p-margin-mobile md:p-margin-desktop">
      <div className="w-full max-w-[440px] bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant p-6 md:p-8 flex flex-col gap-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-primary-container" />

        <div className="flex flex-col items-center text-center gap-2 pt-4">
          <div className="w-12 h-12 bg-primary-container text-on-primary-container rounded-lg flex items-center justify-center mb-2">
            <span className="material-symbols-outlined text-3xl" aria-hidden>
              school
            </span>
          </div>
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary">
            Welcome to CampusConnect
          </h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Sign in to manage your bookings and academic schedule.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-3 bg-error-container border border-error rounded-lg px-4 py-3">
            <span className="material-symbols-outlined text-error text-xl" aria-hidden>
              error
            </span>
            <p className="font-body-sm text-body-sm text-on-error-container">{error}</p>
          </div>
        )}
        {info && (
          <div className="flex items-start gap-3 bg-surface-container-low border border-success-green rounded-lg px-4 py-3">
            <span className="material-symbols-outlined text-success-green text-xl" aria-hidden>
              check_circle
            </span>
            <p className="font-body-sm text-body-sm text-on-surface">{info}</p>
          </div>
        )}

        <form className="flex flex-col gap-4 w-full" onSubmit={handlePasswordSignIn}>
          <div className="flex flex-col gap-1">
            <label className="font-label-md text-label-md text-on-surface" htmlFor="email">
              Institutional Email
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline"
                aria-hidden
              >
                mail
              </span>
              <input
                className="w-full h-[44px] pl-10 pr-3 rounded border border-outline-variant bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:border-primary font-body-md text-body-md transition-shadow"
                id="email"
                name="email"
                placeholder="student@university.edu"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <label className="font-label-md text-label-md text-on-surface" htmlFor="password">
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-body-sm text-body-sm text-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <span
                className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline"
                aria-hidden
              >
                lock
              </span>
              <input
                className="w-full h-[44px] pl-10 pr-3 rounded border border-outline-variant bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:border-primary font-body-md text-body-md transition-shadow"
                id="password"
                name="password"
                placeholder="••••••••"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
          </div>
          <button
            className="w-full h-[44px] bg-primary text-on-primary font-label-md text-label-md rounded hover:bg-campus-blue-dark transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
            type="submit"
            disabled={busy !== null}
          >
            {busy === "password" ? "Signing in…" : "Sign In"}
            <span className="material-symbols-outlined text-sm" aria-hidden>
              arrow_forward
            </span>
          </button>
        </form>

        <div className="flex items-center gap-4 w-full">
          <div className="flex-1 h-[1px] bg-outline-variant" />
          <span className="font-body-sm text-body-sm text-on-surface-variant">or continue with</span>
          <div className="flex-1 h-[1px] bg-outline-variant" />
        </div>

        <div className="flex flex-col gap-3 w-full">
          <button
            className="w-full h-[44px] bg-surface-container-lowest border border-outline-variant text-on-surface font-label-md text-label-md rounded hover:bg-surface-container-low transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            type="button"
            onClick={handleGoogle}
            disabled={busy !== null}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
              <path d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.66 15.63 16.88 16.79 15.72 17.57V20.33H19.28C21.36 18.42 22.56 15.6 22.56 12.25Z" fill="#4285F4" />
              <path d="M12 23C14.97 23 17.46 22.02 19.28 20.33L15.72 17.57C14.74 18.23 13.48 18.63 12 18.63C9.13999 18.63 6.70999 16.7 5.83999 14.11H2.17999V16.95C3.97999 20.53 7.69999 23 12 23Z" fill="#34A853" />
              <path d="M5.83999 14.11C5.60999 13.43 5.48 12.73 5.48 12C5.48 11.27 5.60999 10.57 5.83999 9.89V7.05H2.17999C1.43999 8.53 1 10.22 1 12C1 13.78 1.43999 15.47 2.17999 16.95L5.83999 14.11Z" fill="#FBBC05" />
              <path d="M12 5.38C13.62 5.38 15.06 5.94 16.2 7.02L19.35 3.87C17.45 2.09 14.97 1 12 1C7.69999 1 3.97999 3.47 2.17999 7.05L5.83999 9.89C6.70999 7.3 9.13999 5.38 12 5.38Z" fill="#EA4335" />
            </svg>
            {busy === "google" ? "Redirecting…" : "Google Workspace"}
          </button>
          <button
            className="w-full h-[44px] bg-surface-container-lowest border border-outline-variant text-on-surface font-label-md text-label-md rounded hover:bg-surface-container-low transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            type="button"
            onClick={handleMagicLink}
            disabled={busy !== null}
          >
            <span className="material-symbols-outlined text-outline" aria-hidden>
              auto_awesome
            </span>
            {busy === "magic" ? "Sending…" : "Send Magic Link"}
          </button>
        </div>

        <div className="text-center pt-2">
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Don&apos;t have an account? Sign in with a magic link and one is created for you.
          </p>
        </div>
      </div>
    </main>
  );
}

"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type AuthCardProps = {
  demoEmail: string;
  demoPassword: string;
};

type Mode = "login" | "register";

export function AuthCard({ demoEmail, demoPassword }: AuthCardProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    try {
      const response = await fetch(`/api/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok: boolean; message?: string };

      if (!response.ok || !result.ok) {
        throw new Error(result.message ?? "Authentication failed.");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function tryDemo() {
    setDemoLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      const result = (await response.json()) as { ok: boolean; message?: string };

      if (!response.ok || !result.ok) {
        throw new Error(result.message ?? "Unable to open demo.");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to open demo.");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <section className="rounded-[2rem] border border-white/70 bg-white/85 p-4 shadow-2xl shadow-orange-950/10 backdrop-blur md:p-6">
      <div className="grid grid-cols-2 gap-2 rounded-full bg-slate-100 p-1 text-sm font-semibold text-slate-600">
        {(["login", "register"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setMode(item);
              setError(null);
            }}
            className={`rounded-full px-4 py-2 transition ${
              mode === item ? "bg-slate-950 text-white shadow-lg" : "hover:bg-white"
            }`}
          >
            {item === "login" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-orange-600">StrideCoach</p>
        <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
          {mode === "login" ? "Welcome back, runner." : "Start your next block."}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {mode === "login"
            ? "Log runs, follow adaptive sessions, and keep your next race goal visible."
            : "Create a private workspace for training plans, workouts, run logs, and goals."}
        </p>
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      <form className="mt-6 space-y-4" onSubmit={submit}>
        {mode === "register" ? (
          <label className="block text-sm font-semibold text-slate-700">
            Name
            <input
              name="name"
              required
              autoComplete="name"
              placeholder="Alex Runner"
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            />
          </label>
        ) : null}

        <label className="block text-sm font-semibold text-slate-700">
          Email
          <input
            name="email"
            required
            type="email"
            autoComplete="email"
            defaultValue={mode === "login" ? demoEmail : ""}
            placeholder="you@example.com"
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Password
          <input
            name="password"
            required
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            defaultValue={mode === "login" ? demoPassword : ""}
            placeholder="••••••••"
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
          />
        </label>

        <button
          type="submit"
          disabled={loading || demoLoading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 font-bold text-white shadow-xl shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : null}
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        Demo
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <button
        type="button"
        onClick={tryDemo}
        disabled={loading || demoLoading}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-3 font-bold text-orange-700 transition hover:-translate-y-0.5 hover:bg-orange-100 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {demoLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-orange-300 border-t-orange-700" /> : "⚡"}
        Continue with seeded demo runner
      </button>

      <p className="mt-4 rounded-2xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
        Demo credentials: <span className="font-bold text-slate-700">{demoEmail}</span> /{" "}
        <span className="font-bold text-slate-700">{demoPassword}</span>
      </p>
    </section>
  );
}

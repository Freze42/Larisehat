import { AuthCard } from "@/components/auth-card";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoData } from "@/lib/demo-data";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureDemoData();
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#fff7ed] text-slate-950">
      <div className="absolute inset-x-0 top-0 -z-0 h-[34rem] bg-[radial-gradient(circle_at_top_left,rgba(251,146,60,0.35),transparent_34rem),radial-gradient(circle_at_top_right,rgba(168,85,247,0.22),transparent_30rem)]" />
      <section className="relative z-10 mx-auto grid min-h-screen w-full max-w-7xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div className="py-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/70 px-4 py-2 text-sm font-bold text-orange-700 shadow-sm backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Runna-inspired training, built for your next block
          </div>

          <h1 className="mt-8 max-w-4xl text-5xl font-black leading-[0.95] tracking-[-0.06em] text-slate-950 md:text-7xl">
            Run smarter with a coach-grade training cockpit.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-700">
            StrideCoach combines adaptive running plans, scheduled workouts, detailed run logs, and target tracking in one responsive dashboard backed by PostgreSQL.
          </p>

          <div className="mt-8 grid max-w-2xl gap-4 sm:grid-cols-3">
            {[
              ["5", "weekly runs planned"],
              ["84 km", "month progress"],
              ["1:45", "half goal"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-3xl border border-white/80 bg-white/70 p-5 shadow-xl shadow-orange-900/5 backdrop-blur">
                <p className="text-3xl font-black tracking-tight text-slate-950">{value}</p>
                <p className="mt-1 text-sm font-semibold text-slate-500">{label}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid max-w-3xl gap-4 md:grid-cols-2">
            {[
              ["Adaptive plan builder", "Create race plans with goal dates, weekly frequency, levels, and status tracking."],
              ["Workout calendar", "Schedule tempos, long runs, recovery sessions, benchmark days, and progress checks."],
              ["Run log + effort", "Capture distance, duration, route notes, RPE, and calculated pace for every activity."],
              ["Goal engine", "Track race times, mileage targets, habits, and progress with clear empty states."],
            ].map(([title, copy]) => (
              <div key={title} className="rounded-3xl border border-orange-100 bg-white/65 p-5 backdrop-blur">
                <p className="font-black text-slate-950">{title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-5 -z-10 rounded-[2.5rem] bg-gradient-to-br from-orange-300/50 via-rose-200/40 to-violet-300/40 blur-2xl" />
          <AuthCard demoEmail={DEMO_EMAIL} demoPassword={DEMO_PASSWORD} />
        </div>
      </section>
    </main>
  );
}

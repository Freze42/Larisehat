"use client";

import type {
  AppUser,
  DashboardData,
  GoalRecord,
  PlanRecord,
  ResourceMap,
  ResourceName,
  RunRecord,
  WorkoutRecord,
} from "@/lib/types";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

type DashboardShellProps = {
  user: AppUser;
  initialData: DashboardData;
};

type AnyResource = PlanRecord | WorkoutRecord | RunRecord | GoalRecord;
type ModalState = {
  resource: ResourceName;
  mode: "create" | "edit";
  item?: AnyResource;
};

type Toast = { type: "success" | "error" | "info"; message: string } | null;
type Payload = Record<string, string | number | null>;

const navItems = [
  { id: "overview", label: "Overview", icon: "⌁" },
  { id: "plans", label: "Training plans", icon: "◴" },
  { id: "workouts", label: "Workouts", icon: "▦" },
  { id: "runs", label: "Run log", icon: "↟" },
  { id: "goals", label: "Goals", icon: "◎" },
];

const resourceMeta: Record<ResourceName, { singular: string; plural: string; accent: string }> = {
  plans: { singular: "plan", plural: "plans", accent: "orange" },
  workouts: { singular: "workout", plural: "workouts", accent: "sky" },
  runs: { singular: "run", plural: "runs", accent: "emerald" },
  goals: { singular: "goal", plural: "goals", accent: "violet" },
};

const fieldClass =
  "mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100";
const labelClass = "block text-sm font-bold text-slate-700";

function todayInput(offset = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

function uid() {
  return `temp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function numberFrom(value: FormDataEntryValue | null, fallback = 0) {
  if (typeof value !== "string") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function textFrom(form: FormData, key: string, fallback = "") {
  const value = form.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function nullableTextFrom(form: FormData, key: string) {
  const value = textFrom(form, key);
  return value ? value : null;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00`));
}

function formatLongDate(date: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(`${date}T12:00:00`),
  );
}

function formatPace(seconds: number) {
  if (!seconds) return "—";
  const minutes = Math.floor(seconds / 60);
  const remainder = `${seconds % 60}`.padStart(2, "0");
  return `${minutes}:${remainder}/km`;
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins ? `${hours}h ${mins}m` : `${hours}h`;
}

function daysUntil(date: string) {
  const today = new Date(`${todayInput()}T12:00:00`).getTime();
  const target = new Date(`${date}T12:00:00`).getTime();
  return Math.round((target - today) / 86_400_000);
}

function statusClass(status: string) {
  if (["completed", "achieved"].includes(status)) return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (["scheduled", "active"].includes(status)) return "bg-orange-50 text-orange-700 ring-orange-200";
  if (["planned"].includes(status)) return "bg-sky-50 text-sky-700 ring-sky-200";
  if (["paused", "skipped"].includes(status)) return "bg-slate-100 text-slate-600 ring-slate-200";
  return "bg-violet-50 text-violet-700 ring-violet-200";
}

function goalProgress(goal: GoalRecord) {
  if (goal.targetValue <= 0) return 0;
  if (goal.targetType === "time") {
    return goal.progressValue <= goal.targetValue
      ? 100
      : Math.max(0, Math.min(100, Math.round((goal.targetValue / goal.progressValue) * 100)));
  }

  return Math.max(0, Math.min(100, Math.round((goal.progressValue / goal.targetValue) * 100)));
}

function payloadFromForm(resource: ResourceName, form: FormData): Payload {
  switch (resource) {
    case "plans":
      return {
        name: textFrom(form, "name"),
        raceType: textFrom(form, "raceType", "Half marathon"),
        level: textFrom(form, "level", "Intermediate"),
        goal: textFrom(form, "goal"),
        startDate: textFrom(form, "startDate", todayInput()),
        raceDate: textFrom(form, "raceDate", todayInput(84)),
        weeklyRuns: numberFrom(form.get("weeklyRuns"), 4),
        status: textFrom(form, "status", "active"),
        color: textFrom(form, "color", "#f97316"),
      };
    case "workouts":
      return {
        planId: nullableTextFrom(form, "planId"),
        title: textFrom(form, "title"),
        scheduledDate: textFrom(form, "scheduledDate", todayInput(1)),
        type: textFrom(form, "type", "Easy"),
        distanceKm: numberFrom(form.get("distanceKm"), 0),
        durationMin: numberFrom(form.get("durationMin"), 0),
        intensity: textFrom(form, "intensity", "steady"),
        status: textFrom(form, "status", "scheduled"),
        notes: textFrom(form, "notes"),
      };
    case "runs":
      return {
        workoutId: nullableTextFrom(form, "workoutId"),
        title: textFrom(form, "title"),
        runDate: textFrom(form, "runDate", todayInput()),
        distanceKm: numberFrom(form.get("distanceKm"), 0),
        durationMin: numberFrom(form.get("durationMin"), 0),
        effort: numberFrom(form.get("effort"), 5),
        route: textFrom(form, "route"),
        notes: textFrom(form, "notes"),
      };
    case "goals":
      return {
        title: textFrom(form, "title"),
        targetType: textFrom(form, "targetType", "distance"),
        targetValue: numberFrom(form.get("targetValue"), 0),
        progressValue: numberFrom(form.get("progressValue"), 0),
        deadline: textFrom(form, "deadline", todayInput(60)),
        status: textFrom(form, "status", "active"),
        notes: textFrom(form, "notes"),
      };
  }
}

function optimisticRecord(resource: ResourceName, payload: Payload, existing?: AnyResource): AnyResource {
  const now = new Date().toISOString();
  const createdAt = existing?.createdAt ?? now;
  const id = existing?.id ?? uid();

  switch (resource) {
    case "plans": {
      const plan = existing as PlanRecord | undefined;
      return {
        id,
        name: String(payload.name),
        raceType: String(payload.raceType),
        level: String(payload.level),
        goal: String(payload.goal),
        startDate: String(payload.startDate),
        raceDate: String(payload.raceDate),
        weeklyRuns: Number(payload.weeklyRuns),
        status: String(payload.status) as PlanRecord["status"],
        color: String(payload.color),
        completion: plan?.completion ?? 0,
        createdAt,
        updatedAt: now,
      } satisfies PlanRecord;
    }
    case "workouts":
      return {
        id,
        planId: payload.planId ? String(payload.planId) : null,
        title: String(payload.title),
        scheduledDate: String(payload.scheduledDate),
        type: String(payload.type),
        distanceKm: Number(payload.distanceKm),
        durationMin: Number(payload.durationMin),
        intensity: String(payload.intensity),
        status: String(payload.status) as WorkoutRecord["status"],
        notes: String(payload.notes ?? ""),
        createdAt,
        updatedAt: now,
      } satisfies WorkoutRecord;
    case "runs": {
      const distanceKm = Number(payload.distanceKm);
      const durationMin = Number(payload.durationMin);
      return {
        id,
        workoutId: payload.workoutId ? String(payload.workoutId) : null,
        title: String(payload.title),
        runDate: String(payload.runDate),
        distanceKm,
        durationMin,
        averagePaceSec: distanceKm > 0 ? Math.round((durationMin * 60) / distanceKm) : 0,
        effort: Number(payload.effort),
        route: String(payload.route ?? ""),
        notes: String(payload.notes ?? ""),
        createdAt,
        updatedAt: now,
      } satisfies RunRecord;
    }
    case "goals":
      return {
        id,
        title: String(payload.title),
        targetType: String(payload.targetType),
        targetValue: Number(payload.targetValue),
        progressValue: Number(payload.progressValue),
        deadline: String(payload.deadline),
        status: String(payload.status) as GoalRecord["status"],
        notes: String(payload.notes ?? ""),
        createdAt,
        updatedAt: now,
      } satisfies GoalRecord;
  }
}

function itemTitle(item: AnyResource) {
  if ("name" in item) return item.name;
  return item.title;
}

export function DashboardShell({ user, initialData }: DashboardShellProps) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activePlan = useMemo(
    () => data.plans.find((plan) => plan.status === "active") ?? data.plans[0],
    [data.plans],
  );
  const upcomingWorkouts = useMemo(
    () => [...data.workouts].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
    [data.workouts],
  );
  const recentRuns = useMemo(() => [...data.runs].sort((a, b) => b.runDate.localeCompare(a.runDate)), [data.runs]);
  const maxWeeklyDistance = Math.max(1, ...data.stats.weeklyDistance.map((day) => day.distance));

  function setResource(resource: ResourceName, updater: (items: AnyResource[]) => AnyResource[]) {
    setData((current) => ({
      ...current,
      [resource]: updater(current[resource] as AnyResource[]),
    }) as DashboardData);
  }

  async function submitResource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!modal) return;

    const form = new FormData(event.currentTarget);
    const payload = payloadFromForm(modal.resource, form);
    const optimistic = optimisticRecord(modal.resource, payload, modal.item);
    const snapshot = data;
    const isCreate = modal.mode === "create";

    setSaving(true);
    setToast({ type: "info", message: `Saving ${resourceMeta[modal.resource].singular} optimistically…` });

    if (isCreate) {
      setResource(modal.resource, (items) => [optimistic, ...items]);
    } else {
      setResource(modal.resource, (items) => items.map((item) => (item.id === optimistic.id ? optimistic : item)));
    }

    try {
      const response = await fetch(isCreate ? `/api/${modal.resource}` : `/api/${modal.resource}/${optimistic.id}`, {
        method: isCreate ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok: boolean; item?: AnyResource; message?: string };

      if (!response.ok || !result.ok || !result.item) {
        throw new Error(result.message ?? "Save failed.");
      }

      setResource(modal.resource, (items) => {
        if (isCreate) {
          return items.map((item) => (item.id === optimistic.id ? result.item! : item));
        }

        return items.map((item) => (item.id === result.item!.id ? result.item! : item));
      });
      setModal(null);
      setToast({ type: "success", message: `${resourceMeta[modal.resource].singular} saved.` });
      router.refresh();
    } catch (caught) {
      setData(snapshot);
      setToast({ type: "error", message: caught instanceof Error ? caught.message : "Unable to save." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteResource(resource: ResourceName, item: AnyResource) {
    const confirmed = window.confirm(`Delete “${itemTitle(item)}”? This cannot be undone.`);
    if (!confirmed) return;

    const snapshot = data;
    setDeletingId(item.id);
    setResource(resource, (items) => items.filter((candidate) => candidate.id !== item.id));
    setToast({ type: "info", message: `Deleting ${resourceMeta[resource].singular}…` });

    try {
      const response = await fetch(`/api/${resource}/${item.id}`, { method: "DELETE" });
      const result = (await response.json()) as { ok: boolean; message?: string };

      if (!response.ok || !result.ok) {
        throw new Error(result.message ?? "Delete failed.");
      }

      setToast({ type: "success", message: `${resourceMeta[resource].singular} deleted.` });
      router.refresh();
    } catch (caught) {
      setData(snapshot);
      setToast({ type: "error", message: caught instanceof Error ? caught.message : "Unable to delete." });
    } finally {
      setDeletingId(null);
    }
  }

  async function markWorkoutCompleted(workout: WorkoutRecord) {
    const payload: Payload = {
      ...workout,
      status: "completed",
    };
    const optimistic = optimisticRecord("workouts", payload, workout) as WorkoutRecord;
    const snapshot = data;

    setResource("workouts", (items) => items.map((item) => (item.id === workout.id ? optimistic : item)));
    setToast({ type: "info", message: "Marking workout complete…" });

    try {
      const response = await fetch(`/api/workouts/${workout.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok: boolean; item?: WorkoutRecord; message?: string };

      if (!response.ok || !result.ok || !result.item) {
        throw new Error(result.message ?? "Unable to update workout.");
      }

      setResource("workouts", (items) => items.map((item) => (item.id === workout.id ? result.item! : item)));
      setToast({ type: "success", message: "Workout marked complete." });
      router.refresh();
    } catch (caught) {
      setData(snapshot);
      setToast({ type: "error", message: caught instanceof Error ? caught.message : "Unable to update." });
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-900">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(249,115,22,0.25),transparent_34rem),radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.16),transparent_28rem)]" />
      <div className="relative mx-auto flex w-full max-w-[1500px] gap-4 p-3 md:gap-6 md:p-6">
        <Sidebar user={user} onLogout={logout} />

        <section className="min-w-0 flex-1 space-y-5">
          <MobileTopbar user={user} open={mobileNavOpen} setOpen={setMobileNavOpen} onLogout={logout} />
          {mobileNavOpen ? <MobileNav onNavigate={() => setMobileNavOpen(false)} /> : null}

          <section id="overview" className="scroll-mt-6 rounded-[2rem] bg-white p-5 shadow-2xl shadow-black/20 md:p-7">
            <div className="grid gap-6 lg:grid-cols-[1fr_21rem]">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-black text-orange-700">Today&apos;s training brief</span>
                  {activePlan ? (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-slate-600">
                      {activePlan.raceType} · {activePlan.weeklyRuns} runs/week
                    </span>
                  ) : null}
                </div>
                <h1 className="mt-5 text-4xl font-black leading-none tracking-[-0.055em] text-slate-950 md:text-6xl">
                  Keep the next good run obvious.
                </h1>
                <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 md:text-lg">
                  Plan sessions, log training, watch progress, and adjust your week without leaving the cockpit.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setModal({ resource: "runs", mode: "create" })}
                    className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white shadow-xl shadow-slate-950/20 transition hover:-translate-y-0.5"
                  >
                    Log a run
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ resource: "workouts", mode: "create" })}
                    className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-black text-slate-800 transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50"
                  >
                    Schedule workout
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ resource: "plans", mode: "create" })}
                    className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-black text-slate-800 transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50"
                  >
                    New plan
                  </button>
                </div>
              </div>

              <div className="rounded-[1.75rem] bg-slate-950 p-5 text-white">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300">Next up</p>
                {upcomingWorkouts.length ? (
                  <div className="mt-4">
                    <p className="text-2xl font-black tracking-tight">{upcomingWorkouts[0].title}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {formatLongDate(upcomingWorkouts[0].scheduledDate)} · {upcomingWorkouts[0].distanceKm} km ·{" "}
                      {formatDuration(upcomingWorkouts[0].durationMin)}
                    </p>
                    <div className="mt-5 rounded-2xl bg-white/10 p-4 text-sm text-slate-200">
                      {upcomingWorkouts[0].notes || "No notes yet. Add a cue before heading out."}
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-slate-300">Schedule your first workout and it will appear here.</p>
                )}
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="30-day distance" value={`${data.stats.totalDistance30} km`} helper={`${data.stats.totalRuns30} runs logged`} tone="orange" />
            <MetricCard label="Average pace" value={formatPace(data.stats.avgPaceSec)} helper="Weighted by distance" tone="emerald" />
            <MetricCard label="Workout completion" value={`${data.stats.completionRate}%`} helper="Last 30 days" tone="sky" />
            <MetricCard label="Training load" value={`${data.stats.trainingLoad}`} helper={`${data.stats.streakDays}-day recent streak`} tone="violet" />
          </section>

          <section className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
            <Panel
              id="plans"
              eyebrow="Adaptive planning"
              title="Training plans"
              actionLabel="Create plan"
              onAction={() => setModal({ resource: "plans", mode: "create" })}
            >
              {data.plans.length ? (
                <div className="space-y-4">
                  {data.plans.map((plan) => (
                    <PlanCard
                      key={plan.id}
                      plan={plan}
                      onEdit={() => setModal({ resource: "plans", mode: "edit", item: plan })}
                      onDelete={() => deleteResource("plans", plan)}
                      deleting={deletingId === plan.id}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon="◴"
                  title="No training plan yet"
                  body="Create a race plan with dates, level, weekly frequency, and a clear outcome."
                  action="Create plan"
                  onAction={() => setModal({ resource: "plans", mode: "create" })}
                />
              )}
            </Panel>

            <Panel eyebrow="This week" title="Distance rhythm">
              <div className="flex h-full min-h-80 items-end gap-3 rounded-[1.5rem] bg-slate-50 p-4">
                {data.stats.weeklyDistance.map((day) => (
                  <div key={day.label} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-52 w-full items-end rounded-full bg-white p-1 shadow-inner">
                      <div
                        className="w-full rounded-full bg-gradient-to-t from-orange-500 to-pink-400 transition-all"
                        style={{ height: `${Math.max(7, (day.distance / maxWeeklyDistance) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-slate-500">{day.label}</span>
                    <span className="text-xs font-bold text-slate-900">{day.distance}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <Panel
              id="workouts"
              eyebrow="Plan the week"
              title="Workouts"
              actionLabel="Add workout"
              onAction={() => setModal({ resource: "workouts", mode: "create" })}
            >
              {upcomingWorkouts.length ? (
                <div className="space-y-3">
                  {upcomingWorkouts.map((workout) => (
                    <WorkoutRow
                      key={workout.id}
                      workout={workout}
                      planName={data.plans.find((plan) => plan.id === workout.planId)?.name}
                      onEdit={() => setModal({ resource: "workouts", mode: "edit", item: workout })}
                      onDelete={() => deleteResource("workouts", workout)}
                      onComplete={() => markWorkoutCompleted(workout)}
                      deleting={deletingId === workout.id}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon="▦"
                  title="No workouts scheduled"
                  body="Add easy runs, tempo sessions, long runs, or benchmark workouts."
                  action="Add workout"
                  onAction={() => setModal({ resource: "workouts", mode: "create" })}
                />
              )}
            </Panel>

            <Panel
              id="runs"
              eyebrow="Training log"
              title="Runs"
              actionLabel="Log run"
              onAction={() => setModal({ resource: "runs", mode: "create" })}
            >
              {recentRuns.length ? (
                <div className="space-y-3">
                  {recentRuns.map((run) => (
                    <RunRow
                      key={run.id}
                      run={run}
                      onEdit={() => setModal({ resource: "runs", mode: "edit", item: run })}
                      onDelete={() => deleteResource("runs", run)}
                      deleting={deletingId === run.id}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon="↟"
                  title="No runs logged yet"
                  body="Log distance, duration, effort, route notes, and calculated pace after your next activity."
                  action="Log run"
                  onAction={() => setModal({ resource: "runs", mode: "create" })}
                />
              )}
            </Panel>
          </section>

          <Panel
            id="goals"
            eyebrow="Outcome tracking"
            title="Goals"
            actionLabel="Add goal"
            onAction={() => setModal({ resource: "goals", mode: "create" })}
          >
            {data.goals.length ? (
              <div className="grid gap-4 lg:grid-cols-3">
                {data.goals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onEdit={() => setModal({ resource: "goals", mode: "edit", item: goal })}
                    onDelete={() => deleteResource("goals", goal)}
                    deleting={deletingId === goal.id}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon="◎"
                title="No goals yet"
                body="Add a race-time target, mileage goal, or habit streak to make progress visible."
                action="Add goal"
                onAction={() => setModal({ resource: "goals", mode: "create" })}
              />
            )}
          </Panel>
        </section>
      </div>

      {modal ? (
        <ResourceModal
          modal={modal}
          plans={data.plans}
          workouts={data.workouts}
          saving={saving}
          onClose={() => (saving ? null : setModal(null))}
          onSubmit={submitResource}
        />
      ) : null}

      {toast ? <ToastMessage toast={toast} /> : null}
    </main>
  );
}

function Sidebar({ user, onLogout }: { user: AppUser; onLogout: () => void }) {
  return (
    <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-72 shrink-0 flex-col rounded-[2rem] border border-white/10 bg-white/10 p-4 text-white shadow-2xl shadow-black/20 backdrop-blur md:flex">
      <div className="flex items-center gap-3 rounded-3xl bg-white/10 p-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-fuchsia-500 text-xl font-black shadow-lg shadow-orange-950/30">
          S
        </div>
        <div>
          <p className="text-lg font-black tracking-tight">StrideCoach</p>
          <p className="text-xs font-semibold text-slate-300">Runna-style planner</p>
        </div>
      </div>

      <nav className="mt-8 space-y-2">
        {navItems.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-slate-200 transition hover:bg-white hover:text-slate-950"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-base">{item.icon}</span>
            {item.label}
          </a>
        ))}
      </nav>

      <div className="mt-auto rounded-3xl bg-slate-950/70 p-4">
        <div className="flex items-center gap-3">
          <div className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${user.avatarGradient} font-black`}>
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-black">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-4 w-full rounded-2xl bg-white px-4 py-2.5 text-sm font-black text-slate-950 transition hover:bg-orange-100"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}

function MobileTopbar({
  user,
  open,
  setOpen,
  onLogout,
}: {
  user: AppUser;
  open: boolean;
  setOpen: (open: boolean) => void;
  onLogout: () => void;
}) {
  return (
    <div className="sticky top-3 z-30 rounded-[1.5rem] border border-white/10 bg-slate-900/95 p-3 text-white shadow-xl backdrop-blur md:hidden">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => setOpen(!open)} className="rounded-2xl bg-white/10 px-4 py-2 text-sm font-black">
          {open ? "Close" : "Menu"}
        </button>
        <div className="text-center">
          <p className="font-black">StrideCoach</p>
          <p className="text-xs text-slate-400">{user.name}</p>
        </div>
        <button type="button" onClick={onLogout} className="rounded-2xl bg-white px-4 py-2 text-sm font-black text-slate-950">
          Out
        </button>
      </div>
    </div>
  );
}

function MobileNav({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav className="grid grid-cols-2 gap-2 rounded-[1.5rem] bg-white p-3 shadow-xl md:hidden">
      {navItems.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          onClick={onNavigate}
          className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-black text-slate-700"
        >
          {item.icon} {item.label}
        </a>
      ))}
    </nav>
  );
}

function MetricCard({ label, value, helper, tone }: { label: string; value: string; helper: string; tone: string }) {
  const toneClass: Record<string, string> = {
    orange: "from-orange-500/15 to-orange-50 text-orange-700",
    emerald: "from-emerald-500/15 to-emerald-50 text-emerald-700",
    sky: "from-sky-500/15 to-sky-50 text-sky-700",
    violet: "from-violet-500/15 to-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-[2rem] bg-white p-5 shadow-xl shadow-black/10">
      <div className={`inline-flex rounded-2xl bg-gradient-to-br px-3 py-1 text-xs font-black ${toneClass[tone]}`}>{label}</div>
      <p className="mt-4 text-3xl font-black tracking-tight text-slate-950">{value}</p>
      <p className="mt-1 text-sm font-semibold text-slate-500">{helper}</p>
    </div>
  );
}

function Panel({
  id,
  eyebrow,
  title,
  actionLabel,
  onAction,
  children,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 rounded-[2rem] bg-white p-5 shadow-xl shadow-black/10 md:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-500">{eyebrow}</p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-950">{title}</h2>
        </div>
        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-black text-white transition hover:-translate-y-0.5"
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function PlanCard({
  plan,
  onEdit,
  onDelete,
  deleting,
}: {
  plan: PlanRecord;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  return (
    <article className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: plan.color }} />
            <StatusBadge status={plan.status} />
            <span className="text-xs font-bold text-slate-500">{plan.level}</span>
          </div>
          <h3 className="mt-3 text-xl font-black tracking-tight text-slate-950">{plan.name}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">{plan.goal}</p>
        </div>
        <ActionButtons onEdit={onEdit} onDelete={onDelete} deleting={deleting} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <MiniFact label="Race" value={plan.raceType} />
        <MiniFact label="Date" value={formatDate(plan.raceDate)} />
        <MiniFact label="Frequency" value={`${plan.weeklyRuns}/week`} />
      </div>
      <div className="mt-4">
        <div className="flex justify-between text-xs font-black text-slate-500">
          <span>{formatDate(plan.startDate)}</span>
          <span>{plan.completion}% complete</span>
          <span>{formatDate(plan.raceDate)}</span>
        </div>
        <div className="mt-2 h-3 rounded-full bg-white shadow-inner">
          <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-pink-500" style={{ width: `${plan.completion}%` }} />
        </div>
      </div>
    </article>
  );
}

function WorkoutRow({
  workout,
  planName,
  onEdit,
  onDelete,
  onComplete,
  deleting,
}: {
  workout: WorkoutRecord;
  planName?: string;
  onEdit: () => void;
  onDelete: () => void;
  onComplete: () => void;
  deleting: boolean;
}) {
  const days = daysUntil(workout.scheduledDate);
  return (
    <article className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={workout.status} />
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-black text-slate-500">{workout.type}</span>
            <span className="text-xs font-bold text-slate-400">
              {days === 0 ? "Today" : days > 0 ? `in ${days}d` : `${Math.abs(days)}d ago`}
            </span>
          </div>
          <h3 className="mt-3 font-black tracking-tight text-slate-950">{workout.title}</h3>
          <p className="mt-1 text-sm text-slate-500">
            {formatDate(workout.scheduledDate)} · {workout.distanceKm} km · {formatDuration(workout.durationMin)}
          </p>
          {planName ? <p className="mt-1 text-xs font-bold text-orange-600">{planName}</p> : null}
        </div>
        <ActionButtons onEdit={onEdit} onDelete={onDelete} deleting={deleting} />
      </div>
      {workout.notes ? <p className="mt-3 rounded-2xl bg-white p-3 text-sm leading-6 text-slate-600">{workout.notes}</p> : null}
      {workout.status !== "completed" ? (
        <button
          type="button"
          onClick={onComplete}
          className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-700 transition hover:bg-emerald-100"
        >
          Mark complete
        </button>
      ) : null}
    </article>
  );
}

function RunRow({
  run,
  onEdit,
  onDelete,
  deleting,
}: {
  run: RunRecord;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  return (
    <article className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-600">{formatLongDate(run.runDate)}</p>
          <h3 className="mt-2 font-black tracking-tight text-slate-950">{run.title}</h3>
          <p className="mt-1 text-sm text-slate-500">{run.route || "No route added"}</p>
        </div>
        <ActionButtons onEdit={onEdit} onDelete={onDelete} deleting={deleting} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniFact label="Distance" value={`${run.distanceKm} km`} />
        <MiniFact label="Duration" value={formatDuration(run.durationMin)} />
        <MiniFact label="Pace" value={formatPace(run.averagePaceSec)} />
        <MiniFact label="Effort" value={`${run.effort}/10`} />
      </div>
      {run.notes ? <p className="mt-3 rounded-2xl bg-white p-3 text-sm leading-6 text-slate-600">{run.notes}</p> : null}
    </article>
  );
}

function GoalCard({
  goal,
  onEdit,
  onDelete,
  deleting,
}: {
  goal: GoalRecord;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const progress = goalProgress(goal);
  return (
    <article className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <StatusBadge status={goal.status} />
          <h3 className="mt-3 font-black tracking-tight text-slate-950">{goal.title}</h3>
          <p className="mt-1 text-sm text-slate-500">Due {formatLongDate(goal.deadline)}</p>
        </div>
        <ActionButtons onEdit={onEdit} onDelete={onDelete} deleting={deleting} />
      </div>
      <div className="mt-5">
        <div className="flex justify-between text-xs font-black text-slate-500">
          <span>{goal.progressValue}</span>
          <span>{progress}%</span>
          <span>{goal.targetValue}</span>
        </div>
        <div className="mt-2 h-3 rounded-full bg-white shadow-inner">
          <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <p className="mt-3 text-xs font-black uppercase tracking-[0.2em] text-violet-500">{goal.targetType}</p>
      {goal.notes ? <p className="mt-2 text-sm leading-6 text-slate-600">{goal.notes}</p> : null}
    </article>
  );
}

function MiniFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-3">
      <p className="text-[0.68rem] font-black uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-black text-slate-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-black ring-1 ${statusClass(status)}`}>{status}</span>;
}

function ActionButtons({ onEdit, onDelete, deleting }: { onEdit: () => void; onDelete: () => void; deleting: boolean }) {
  return (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        onClick={onEdit}
        className="rounded-xl bg-white px-3 py-2 text-xs font-black text-slate-700 shadow-sm transition hover:bg-orange-50 hover:text-orange-700"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        disabled={deleting}
        className="rounded-xl bg-white px-3 py-2 text-xs font-black text-rose-600 shadow-sm transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deleting ? "…" : "Delete"}
      </button>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  body,
  action,
  onAction,
}: {
  icon: string;
  title: string;
  body: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="grid min-h-72 place-items-center rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
      <div>
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-2xl shadow-sm">{icon}</div>
        <h3 className="mt-4 text-lg font-black tracking-tight text-slate-950">{title}</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{body}</p>
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5"
        >
          {action}
        </button>
      </div>
    </div>
  );
}

function ResourceModal({
  modal,
  plans,
  workouts,
  saving,
  onClose,
  onSubmit,
}: {
  modal: ModalState;
  plans: PlanRecord[];
  workouts: WorkoutRecord[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const meta = resourceMeta[modal.resource];
  const title = modal.mode === "create" ? `Create ${meta.singular}` : `Edit ${meta.singular}`;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] bg-white p-5 shadow-2xl md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-500">{meta.plural}</p>
            <h2 className="mt-1 text-3xl font-black tracking-tight text-slate-950">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-black text-slate-700">
            Close
          </button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={onSubmit}>
          {modal.resource === "plans" ? <PlanFields item={modal.item as PlanRecord | undefined} /> : null}
          {modal.resource === "workouts" ? (
            <WorkoutFields item={modal.item as WorkoutRecord | undefined} plans={plans} />
          ) : null}
          {modal.resource === "runs" ? <RunFields item={modal.item as RunRecord | undefined} workouts={workouts} /> : null}
          {modal.resource === "goals" ? <GoalFields item={modal.item as GoalRecord | undefined} /> : null}

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-black text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white shadow-xl shadow-slate-950/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : null}
              Save {meta.singular}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PlanFields({ item }: { item?: PlanRecord }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <label className={`${labelClass} md:col-span-2`}>
        Plan name
        <input name="name" required defaultValue={item?.name ?? ""} placeholder="Spring half marathon builder" className={fieldClass} />
      </label>
      <label className={labelClass}>
        Race type
        <select name="raceType" defaultValue={item?.raceType ?? "Half marathon"} className={fieldClass}>
          {['5K', '10K', 'Half marathon', 'Marathon', 'Ultra', 'Base building'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Level
        <select name="level" defaultValue={item?.level ?? "Intermediate"} className={fieldClass}>
          {['Beginner', 'Improver', 'Intermediate', 'Advanced'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className={`${labelClass} md:col-span-2`}>
        Goal
        <textarea name="goal" required defaultValue={item?.goal ?? ""} placeholder="Run a controlled negative split on race day" className={`${fieldClass} min-h-28`} />
      </label>
      <label className={labelClass}>
        Start date
        <input name="startDate" type="date" required defaultValue={item?.startDate ?? todayInput()} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Race date
        <input name="raceDate" type="date" required defaultValue={item?.raceDate ?? todayInput(84)} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Weekly runs
        <input name="weeklyRuns" type="number" min="1" max="7" required defaultValue={item?.weeklyRuns ?? 4} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Status
        <select name="status" defaultValue={item?.status ?? "active"} className={fieldClass}>
          {['active', 'planned', 'paused', 'completed'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Accent color
        <input name="color" type="color" defaultValue={item?.color ?? "#f97316"} className={`${fieldClass} h-14 p-2`} />
      </label>
    </div>
  );
}

function WorkoutFields({ item, plans }: { item?: WorkoutRecord; plans: PlanRecord[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <label className={`${labelClass} md:col-span-2`}>
        Workout title
        <input name="title" required defaultValue={item?.title ?? ""} placeholder="Threshold cruise intervals" className={fieldClass} />
      </label>
      <label className={labelClass}>
        Plan
        <select name="planId" defaultValue={item?.planId ?? ""} className={fieldClass}>
          <option value="">No plan</option>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Type
        <select name="type" defaultValue={item?.type ?? "Easy"} className={fieldClass}>
          {['Easy', 'Tempo', 'Intervals', 'Long run', 'Recovery', 'Benchmark', 'Strength'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Scheduled date
        <input name="scheduledDate" type="date" required defaultValue={item?.scheduledDate ?? todayInput(1)} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Distance km
        <input name="distanceKm" type="number" min="0" step="0.1" required defaultValue={item?.distanceKm ?? 8} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Duration minutes
        <input name="durationMin" type="number" min="0" required defaultValue={item?.durationMin ?? 45} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Intensity
        <input name="intensity" defaultValue={item?.intensity ?? "steady"} placeholder="low, steady, hard" className={fieldClass} />
      </label>
      <label className={labelClass}>
        Status
        <select name="status" defaultValue={item?.status ?? "scheduled"} className={fieldClass}>
          {['scheduled', 'completed', 'skipped'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className={`${labelClass} md:col-span-2`}>
        Notes
        <textarea name="notes" defaultValue={item?.notes ?? ""} placeholder="Warm-up, main set, cooldown, cues…" className={`${fieldClass} min-h-28`} />
      </label>
    </div>
  );
}

function RunFields({ item, workouts }: { item?: RunRecord; workouts: WorkoutRecord[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <label className={`${labelClass} md:col-span-2`}>
        Run title
        <input name="title" required defaultValue={item?.title ?? ""} placeholder="Canal path progression" className={fieldClass} />
      </label>
      <label className={labelClass}>
        Linked workout
        <select name="workoutId" defaultValue={item?.workoutId ?? ""} className={fieldClass}>
          <option value="">No workout</option>
          {workouts.map((workout) => (
            <option key={workout.id} value={workout.id}>
              {formatDate(workout.scheduledDate)} · {workout.title}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Run date
        <input name="runDate" type="date" required defaultValue={item?.runDate ?? todayInput()} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Distance km
        <input name="distanceKm" type="number" min="0" step="0.1" required defaultValue={item?.distanceKm ?? 6} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Duration minutes
        <input name="durationMin" type="number" min="0" required defaultValue={item?.durationMin ?? 35} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Effort / 10
        <input name="effort" type="number" min="1" max="10" required defaultValue={item?.effort ?? 5} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Route
        <input name="route" defaultValue={item?.route ?? ""} placeholder="River loop" className={fieldClass} />
      </label>
      <label className={`${labelClass} md:col-span-2`}>
        Notes
        <textarea name="notes" defaultValue={item?.notes ?? ""} placeholder="How did it feel? Fuel, weather, niggles…" className={`${fieldClass} min-h-28`} />
      </label>
    </div>
  );
}

function GoalFields({ item }: { item?: GoalRecord }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <label className={`${labelClass} md:col-span-2`}>
        Goal title
        <input name="title" required defaultValue={item?.title ?? ""} placeholder="Monthly distance" className={fieldClass} />
      </label>
      <label className={labelClass}>
        Target type
        <select name="targetType" defaultValue={item?.targetType ?? "distance"} className={fieldClass}>
          {['distance', 'time', 'habit', 'race', 'consistency'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Deadline
        <input name="deadline" type="date" required defaultValue={item?.deadline ?? todayInput(45)} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Target value
        <input name="targetValue" type="number" min="0" step="0.1" required defaultValue={item?.targetValue ?? 100} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Current progress
        <input name="progressValue" type="number" min="0" step="0.1" required defaultValue={item?.progressValue ?? 0} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Status
        <select name="status" defaultValue={item?.status ?? "active"} className={fieldClass}>
          {['active', 'achieved', 'paused'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className={`${labelClass} md:col-span-2`}>
        Notes
        <textarea name="notes" defaultValue={item?.notes ?? ""} placeholder="Why it matters and how you will measure it…" className={`${fieldClass} min-h-28`} />
      </label>
    </div>
  );
}

function ToastMessage({ toast }: { toast: Exclude<Toast, null> }) {
  const classes = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-rose-200 bg-rose-50 text-rose-800",
    info: "border-sky-200 bg-sky-50 text-sky-800",
  };

  return (
    <div className={`fixed bottom-5 right-5 z-[60] max-w-sm rounded-2xl border px-4 py-3 text-sm font-bold shadow-2xl ${classes[toast.type]}`}>
      {toast.message}
    </div>
  );
}

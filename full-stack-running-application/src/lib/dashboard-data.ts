import { db } from "@/db";
import { goals, runs, trainingPlans, workouts } from "@/db/schema";
import type {
  DashboardData,
  GoalRecord,
  GoalStatus,
  PlanRecord,
  PlanStatus,
  RunRecord,
  WorkoutRecord,
  WorkoutStatus,
} from "@/lib/types";
import { desc, eq } from "drizzle-orm";

function asDateString(value: string | Date) {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return value;
}

function asDateTime(value: string | Date) {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return value;
}

function asNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined) {
    return 0;
  }

  return typeof value === "number" ? value : Number(value);
}

function todayString(offset = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

function daysBetween(start: string, end: string) {
  const startMs = new Date(`${start}T12:00:00`).getTime();
  const endMs = new Date(`${end}T12:00:00`).getTime();
  return Math.max(1, Math.round((endMs - startMs) / 86_400_000));
}

function planCompletion(startDate: string, raceDate: string, status: string) {
  if (status === "completed") {
    return 100;
  }

  if (status === "planned") {
    return 0;
  }

  const elapsed = daysBetween(startDate, todayString());
  const total = daysBetween(startDate, raceDate);
  return Math.max(0, Math.min(100, Math.round((elapsed / total) * 100)));
}

function getStreak(runDates: string[]) {
  const uniqueDates = [...new Set(runDates)].sort((a, b) => (a < b ? 1 : -1));

  if (uniqueDates.length === 0) {
    return 0;
  }

  let streak = 1;
  let cursor = uniqueDates[0];

  for (const date of uniqueDates.slice(1)) {
    const expected = new Date(`${cursor}T12:00:00`);
    expected.setDate(expected.getDate() - 1);
    const expectedString = expected.toISOString().slice(0, 10);

    if (date !== expectedString) {
      break;
    }

    streak += 1;
    cursor = date;
  }

  return streak;
}

function weeklyDistance(runRecords: RunRecord[]) {
  return Array.from({ length: 7 }).map((_, index) => {
    const offset = index - 6;
    const date = todayString(offset);
    const label = new Date(`${date}T12:00:00`).toLocaleDateString("en", { weekday: "short" });
    const distance = runRecords
      .filter((run) => run.runDate === date)
      .reduce((sum, run) => sum + run.distanceKm, 0);

    return { label, distance: Math.round(distance * 10) / 10 };
  });
}

function buildStats(runRecords: RunRecord[], workoutRecords: WorkoutRecord[]) {
  const cutoff = todayString(-30);
  const recentRuns = runRecords.filter((run) => run.runDate >= cutoff);
  const totalDistance30 = recentRuns.reduce((sum, run) => sum + run.distanceKm, 0);
  const totalMinutes30 = recentRuns.reduce((sum, run) => sum + run.durationMin, 0);
  const avgPaceSec = totalDistance30 > 0 ? Math.round((totalMinutes30 * 60) / totalDistance30) : 0;
  const recentWorkouts = workoutRecords.filter((workout) => workout.scheduledDate >= cutoff);
  const completedWorkouts = recentWorkouts.filter((workout) => workout.status === "completed").length;
  const completionRate = recentWorkouts.length ? Math.round((completedWorkouts / recentWorkouts.length) * 100) : 0;
  const trainingLoad = Math.round(recentRuns.reduce((sum, run) => sum + run.distanceKm * run.effort, 0));

  return {
    totalDistance30: Math.round(totalDistance30 * 10) / 10,
    totalRuns30: recentRuns.length,
    avgPaceSec,
    completionRate,
    trainingLoad,
    streakDays: getStreak(runRecords.map((run) => run.runDate)),
    weeklyDistance: weeklyDistance(runRecords),
  };
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [planRows, workoutRows, runRows, goalRows] = await Promise.all([
    db.select().from(trainingPlans).where(eq(trainingPlans.userId, userId)).orderBy(desc(trainingPlans.updatedAt)),
    db.select().from(workouts).where(eq(workouts.userId, userId)).orderBy(desc(workouts.scheduledDate)),
    db.select().from(runs).where(eq(runs.userId, userId)).orderBy(desc(runs.runDate)),
    db.select().from(goals).where(eq(goals.userId, userId)).orderBy(desc(goals.updatedAt)),
  ]);

  const plans: PlanRecord[] = planRows.map((plan) => {
    const startDate = asDateString(plan.startDate);
    const raceDate = asDateString(plan.raceDate);

    return {
      id: plan.id,
      name: plan.name,
      raceType: plan.raceType,
      level: plan.level,
      goal: plan.goal,
      startDate,
      raceDate,
      weeklyRuns: plan.weeklyRuns,
      status: plan.status as PlanStatus,
      color: plan.color,
      completion: planCompletion(startDate, raceDate, plan.status),
      createdAt: asDateTime(plan.createdAt),
      updatedAt: asDateTime(plan.updatedAt),
    };
  });

  const workoutRecords: WorkoutRecord[] = workoutRows.map((workout) => ({
    id: workout.id,
    planId: workout.planId,
    title: workout.title,
    scheduledDate: asDateString(workout.scheduledDate),
    type: workout.type,
    distanceKm: asNumber(workout.distanceKm),
    durationMin: workout.durationMin,
    intensity: workout.intensity,
    status: workout.status as WorkoutStatus,
    notes: workout.notes,
    createdAt: asDateTime(workout.createdAt),
    updatedAt: asDateTime(workout.updatedAt),
  }));

  const runRecords: RunRecord[] = runRows.map((run) => ({
    id: run.id,
    workoutId: run.workoutId,
    title: run.title,
    runDate: asDateString(run.runDate),
    distanceKm: asNumber(run.distanceKm),
    durationMin: run.durationMin,
    averagePaceSec: run.averagePaceSec,
    effort: run.effort,
    route: run.route,
    notes: run.notes,
    createdAt: asDateTime(run.createdAt),
    updatedAt: asDateTime(run.updatedAt),
  }));

  const goalRecords: GoalRecord[] = goalRows.map((goal) => ({
    id: goal.id,
    title: goal.title,
    targetType: goal.targetType,
    targetValue: asNumber(goal.targetValue),
    progressValue: asNumber(goal.progressValue),
    deadline: asDateString(goal.deadline),
    status: goal.status as GoalStatus,
    notes: goal.notes,
    createdAt: asDateTime(goal.createdAt),
    updatedAt: asDateTime(goal.updatedAt),
  }));

  return {
    plans,
    workouts: workoutRecords,
    runs: runRecords,
    goals: goalRecords,
    stats: buildStats(runRecords, workoutRecords),
  };
}

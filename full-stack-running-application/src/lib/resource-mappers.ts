import type { goals, runs, trainingPlans, workouts } from "@/db/schema";
import type {
  GoalRecord,
  GoalStatus,
  PlanRecord,
  PlanStatus,
  RunRecord,
  WorkoutRecord,
  WorkoutStatus,
} from "@/lib/types";

function asDateString(value: string | Date) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function asDateTime(value: string | Date) {
  return value instanceof Date ? value.toISOString() : value;
}

function asNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined) {
    return 0;
  }

  return typeof value === "number" ? value : Number(value);
}

function todayString() {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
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

export function toPlanRecord(plan: typeof trainingPlans.$inferSelect): PlanRecord {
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
}

export function toWorkoutRecord(workout: typeof workouts.$inferSelect): WorkoutRecord {
  return {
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
  };
}

export function toRunRecord(run: typeof runs.$inferSelect): RunRecord {
  return {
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
  };
}

export function toGoalRecord(goal: typeof goals.$inferSelect): GoalRecord {
  return {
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
  };
}

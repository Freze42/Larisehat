export type AppUser = {
  id: string;
  name: string;
  email: string;
  avatarGradient: string;
};

export type PlanStatus = "active" | "planned" | "paused" | "completed";
export type WorkoutStatus = "scheduled" | "completed" | "skipped";
export type GoalStatus = "active" | "achieved" | "paused";

export type PlanRecord = {
  id: string;
  name: string;
  raceType: string;
  level: string;
  goal: string;
  startDate: string;
  raceDate: string;
  weeklyRuns: number;
  status: PlanStatus;
  color: string;
  completion: number;
  createdAt: string;
  updatedAt: string;
};

export type WorkoutRecord = {
  id: string;
  planId: string | null;
  title: string;
  scheduledDate: string;
  type: string;
  distanceKm: number;
  durationMin: number;
  intensity: string;
  status: WorkoutStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type RunRecord = {
  id: string;
  workoutId: string | null;
  title: string;
  runDate: string;
  distanceKm: number;
  durationMin: number;
  averagePaceSec: number;
  effort: number;
  route: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type GoalRecord = {
  id: string;
  title: string;
  targetType: string;
  targetValue: number;
  progressValue: number;
  deadline: string;
  status: GoalStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type DashboardStats = {
  totalDistance30: number;
  totalRuns30: number;
  avgPaceSec: number;
  completionRate: number;
  trainingLoad: number;
  streakDays: number;
  weeklyDistance: Array<{ label: string; distance: number }>;
};

export type DashboardData = {
  plans: PlanRecord[];
  workouts: WorkoutRecord[];
  runs: RunRecord[];
  goals: GoalRecord[];
  stats: DashboardStats;
};

export type ResourceName = "plans" | "workouts" | "runs" | "goals";

export type ResourceMap = {
  plans: PlanRecord;
  workouts: WorkoutRecord;
  runs: RunRecord;
  goals: GoalRecord;
};

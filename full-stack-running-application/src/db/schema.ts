import { randomUUID } from "node:crypto";
import {
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().$defaultFn(randomUUID);
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const users = pgTable(
  "users",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    avatarGradient: text("avatar_gradient").notNull().default("from-orange-500 to-rose-500"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_idx").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ],
);

export const trainingPlans = pgTable(
  "training_plans",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    raceType: text("race_type").notNull(),
    level: text("level").notNull(),
    goal: text("goal").notNull(),
    startDate: date("start_date").notNull(),
    raceDate: date("race_date").notNull(),
    weeklyRuns: integer("weekly_runs").notNull().default(4),
    status: text("status").notNull().default("active"),
    color: text("color").notNull().default("#f97316"),
    ...timestamps,
  },
  (table) => [index("training_plans_user_id_idx").on(table.userId)],
);

export const workouts = pgTable(
  "workouts",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: uuid("plan_id").references(() => trainingPlans.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    scheduledDate: date("scheduled_date").notNull(),
    type: text("type").notNull(),
    distanceKm: numeric("distance_km", { precision: 7, scale: 2 }).notNull().default("0"),
    durationMin: integer("duration_min").notNull().default(0),
    intensity: text("intensity").notNull().default("steady"),
    status: text("status").notNull().default("scheduled"),
    notes: text("notes").notNull().default(""),
    ...timestamps,
  },
  (table) => [
    index("workouts_user_id_idx").on(table.userId),
    index("workouts_plan_id_idx").on(table.planId),
    index("workouts_scheduled_date_idx").on(table.scheduledDate),
  ],
);

export const runs = pgTable(
  "runs",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workoutId: uuid("workout_id").references(() => workouts.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    runDate: date("run_date").notNull(),
    distanceKm: numeric("distance_km", { precision: 7, scale: 2 }).notNull().default("0"),
    durationMin: integer("duration_min").notNull().default(0),
    averagePaceSec: integer("average_pace_sec").notNull().default(0),
    effort: integer("effort").notNull().default(5),
    route: text("route").notNull().default(""),
    notes: text("notes").notNull().default(""),
    ...timestamps,
  },
  (table) => [
    index("runs_user_id_idx").on(table.userId),
    index("runs_workout_id_idx").on(table.workoutId),
    index("runs_run_date_idx").on(table.runDate),
  ],
);

export const goals = pgTable(
  "goals",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    targetType: text("target_type").notNull(),
    targetValue: numeric("target_value", { precision: 8, scale: 2 }).notNull().default("0"),
    progressValue: numeric("progress_value", { precision: 8, scale: 2 }).notNull().default("0"),
    deadline: date("deadline").notNull(),
    status: text("status").notNull().default("active"),
    notes: text("notes").notNull().default(""),
    ...timestamps,
  },
  (table) => [index("goals_user_id_idx").on(table.userId)],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type TrainingPlan = typeof trainingPlans.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type Run = typeof runs.$inferSelect;
export type Goal = typeof goals.$inferSelect;

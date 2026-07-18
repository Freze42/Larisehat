import { db } from "@/db";
import { workouts } from "@/db/schema";
import {
  clamp,
  dateValue,
  integerValue,
  jsonError,
  nullableString,
  numericString,
  readJson,
  requireApiUser,
  requiredString,
  stringValue,
} from "@/lib/api";
import { toWorkoutRecord } from "@/lib/resource-mappers";
import { and, eq } from "drizzle-orm";

type RouteContext = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const body = await readJson(request);

  try {
    const [workout] = await db
      .update(workouts)
      .set({
        planId: nullableString(body.planId),
        title: requiredString(body.title, "Workout title"),
        scheduledDate: dateValue(body.scheduledDate, "Scheduled date"),
        type: requiredString(body.type, "Workout type"),
        distanceKm: numericString(body.distanceKm, 0),
        durationMin: clamp(integerValue(body.durationMin, 0), 0, 600),
        intensity: stringValue(body.intensity, "steady"),
        status: stringValue(body.status, "scheduled"),
        notes: stringValue(body.notes),
        updatedAt: new Date(),
      })
      .where(and(eq(workouts.id, id), eq(workouts.userId, user.id)))
      .returning();

    if (!workout) {
      return jsonError("Workout not found.", 404);
    }

    return Response.json({ ok: true, item: toWorkoutRecord(workout) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update workout.";
    return jsonError(message, 400);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const [workout] = await db
    .delete(workouts)
    .where(and(eq(workouts.id, id), eq(workouts.userId, user.id)))
    .returning({ id: workouts.id });

  if (!workout) {
    return jsonError("Workout not found.", 404);
  }

  return Response.json({ ok: true, id: workout.id });
}

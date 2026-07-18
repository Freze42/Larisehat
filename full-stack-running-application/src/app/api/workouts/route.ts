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

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const body = await readJson(request);

  try {
    const [workout] = await db
      .insert(workouts)
      .values({
        userId: user.id,
        planId: nullableString(body.planId),
        title: requiredString(body.title, "Workout title"),
        scheduledDate: dateValue(body.scheduledDate, "Scheduled date"),
        type: requiredString(body.type, "Workout type"),
        distanceKm: numericString(body.distanceKm, 0),
        durationMin: clamp(integerValue(body.durationMin, 0), 0, 600),
        intensity: stringValue(body.intensity, "steady"),
        status: stringValue(body.status, "scheduled"),
        notes: stringValue(body.notes),
      })
      .returning();

    return Response.json({ ok: true, item: toWorkoutRecord(workout) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create workout.";
    return jsonError(message, 400);
  }
}

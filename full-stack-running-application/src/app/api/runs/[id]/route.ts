import { db } from "@/db";
import { runs } from "@/db/schema";
import {
  clamp,
  dateValue,
  integerValue,
  jsonError,
  nullableString,
  numberValue,
  numericString,
  readJson,
  requireApiUser,
  requiredString,
  stringValue,
} from "@/lib/api";
import { toRunRecord } from "@/lib/resource-mappers";
import { and, eq } from "drizzle-orm";

type RouteContext = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

function paceSeconds(distanceKm: number, durationMin: number) {
  return distanceKm > 0 ? Math.round((durationMin * 60) / distanceKm) : 0;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const body = await readJson(request);

  try {
    const distanceKm = numberValue(body.distanceKm, 0);
    const durationMin = clamp(integerValue(body.durationMin, 0), 0, 1000);
    const [run] = await db
      .update(runs)
      .set({
        workoutId: nullableString(body.workoutId),
        title: requiredString(body.title, "Run title"),
        runDate: dateValue(body.runDate, "Run date"),
        distanceKm: numericString(distanceKm, 0),
        durationMin,
        averagePaceSec: paceSeconds(distanceKm, durationMin),
        effort: clamp(integerValue(body.effort, 5), 1, 10),
        route: stringValue(body.route),
        notes: stringValue(body.notes),
        updatedAt: new Date(),
      })
      .where(and(eq(runs.id, id), eq(runs.userId, user.id)))
      .returning();

    if (!run) {
      return jsonError("Run not found.", 404);
    }

    return Response.json({ ok: true, item: toRunRecord(run) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update run.";
    return jsonError(message, 400);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const [run] = await db
    .delete(runs)
    .where(and(eq(runs.id, id), eq(runs.userId, user.id)))
    .returning({ id: runs.id });

  if (!run) {
    return jsonError("Run not found.", 404);
  }

  return Response.json({ ok: true, id: run.id });
}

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

export const dynamic = "force-dynamic";

function paceSeconds(distanceKm: number, durationMin: number) {
  return distanceKm > 0 ? Math.round((durationMin * 60) / distanceKm) : 0;
}

export async function POST(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const body = await readJson(request);

  try {
    const distanceKm = numberValue(body.distanceKm, 0);
    const durationMin = clamp(integerValue(body.durationMin, 0), 0, 1000);
    const [run] = await db
      .insert(runs)
      .values({
        userId: user.id,
        workoutId: nullableString(body.workoutId),
        title: requiredString(body.title, "Run title"),
        runDate: dateValue(body.runDate, "Run date"),
        distanceKm: numericString(distanceKm, 0),
        durationMin,
        averagePaceSec: paceSeconds(distanceKm, durationMin),
        effort: clamp(integerValue(body.effort, 5), 1, 10),
        route: stringValue(body.route),
        notes: stringValue(body.notes),
      })
      .returning();

    return Response.json({ ok: true, item: toRunRecord(run) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create run.";
    return jsonError(message, 400);
  }
}

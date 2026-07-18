import { db } from "@/db";
import { trainingPlans } from "@/db/schema";
import {
  clamp,
  dateValue,
  integerValue,
  jsonError,
  readJson,
  requireApiUser,
  requiredString,
  stringValue,
} from "@/lib/api";
import { toPlanRecord } from "@/lib/resource-mappers";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const body = await readJson(request);

  try {
    const [plan] = await db
      .insert(trainingPlans)
      .values({
        userId: user.id,
        name: requiredString(body.name, "Plan name"),
        raceType: requiredString(body.raceType, "Race type"),
        level: requiredString(body.level, "Level"),
        goal: requiredString(body.goal, "Goal"),
        startDate: dateValue(body.startDate, "Start date"),
        raceDate: dateValue(body.raceDate, "Race date"),
        weeklyRuns: clamp(integerValue(body.weeklyRuns, 4), 1, 7),
        status: stringValue(body.status, "active"),
        color: stringValue(body.color, "#f97316"),
      })
      .returning();

    return Response.json({ ok: true, item: toPlanRecord(plan) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create plan.";
    return jsonError(message, 400);
  }
}

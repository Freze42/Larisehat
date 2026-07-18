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
import { and, eq } from "drizzle-orm";

type RouteContext = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const body = await readJson(request);

  try {
    const [plan] = await db
      .update(trainingPlans)
      .set({
        name: requiredString(body.name, "Plan name"),
        raceType: requiredString(body.raceType, "Race type"),
        level: requiredString(body.level, "Level"),
        goal: requiredString(body.goal, "Goal"),
        startDate: dateValue(body.startDate, "Start date"),
        raceDate: dateValue(body.raceDate, "Race date"),
        weeklyRuns: clamp(integerValue(body.weeklyRuns, 4), 1, 7),
        status: stringValue(body.status, "active"),
        color: stringValue(body.color, "#f97316"),
        updatedAt: new Date(),
      })
      .where(and(eq(trainingPlans.id, id), eq(trainingPlans.userId, user.id)))
      .returning();

    if (!plan) {
      return jsonError("Plan not found.", 404);
    }

    return Response.json({ ok: true, item: toPlanRecord(plan) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update plan.";
    return jsonError(message, 400);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const [plan] = await db
    .delete(trainingPlans)
    .where(and(eq(trainingPlans.id, id), eq(trainingPlans.userId, user.id)))
    .returning({ id: trainingPlans.id });

  if (!plan) {
    return jsonError("Plan not found.", 404);
  }

  return Response.json({ ok: true, id: plan.id });
}

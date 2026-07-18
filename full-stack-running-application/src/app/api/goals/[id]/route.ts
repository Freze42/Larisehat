import { db } from "@/db";
import { goals } from "@/db/schema";
import {
  dateValue,
  jsonError,
  numericString,
  readJson,
  requireApiUser,
  requiredString,
  stringValue,
} from "@/lib/api";
import { toGoalRecord } from "@/lib/resource-mappers";
import { and, eq } from "drizzle-orm";

type RouteContext = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const body = await readJson(request);

  try {
    const [goal] = await db
      .update(goals)
      .set({
        title: requiredString(body.title, "Goal title"),
        targetType: requiredString(body.targetType, "Target type"),
        targetValue: numericString(body.targetValue, 0),
        progressValue: numericString(body.progressValue, 0),
        deadline: dateValue(body.deadline, "Deadline"),
        status: stringValue(body.status, "active"),
        notes: stringValue(body.notes),
        updatedAt: new Date(),
      })
      .where(and(eq(goals.id, id), eq(goals.userId, user.id)))
      .returning();

    if (!goal) {
      return jsonError("Goal not found.", 404);
    }

    return Response.json({ ok: true, item: toGoalRecord(goal) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update goal.";
    return jsonError(message, 400);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const { id } = await context.params;
  const [goal] = await db
    .delete(goals)
    .where(and(eq(goals.id, id), eq(goals.userId, user.id)))
    .returning({ id: goals.id });

  if (!goal) {
    return jsonError("Goal not found.", 404);
  }

  return Response.json({ ok: true, id: goal.id });
}

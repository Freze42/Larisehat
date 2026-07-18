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

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const body = await readJson(request);

  try {
    const [goal] = await db
      .insert(goals)
      .values({
        userId: user.id,
        title: requiredString(body.title, "Goal title"),
        targetType: requiredString(body.targetType, "Target type"),
        targetValue: numericString(body.targetValue, 0),
        progressValue: numericString(body.progressValue, 0),
        deadline: dateValue(body.deadline, "Deadline"),
        status: stringValue(body.status, "active"),
        notes: stringValue(body.notes),
      })
      .returning();

    return Response.json({ ok: true, item: toGoalRecord(goal) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create goal.";
    return jsonError(message, 400);
  }
}

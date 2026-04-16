import { db } from "@workspace/db";
import { activityLogTable } from "@workspace/db";

export async function logActivity(type: string, description: string, entityName: string) {
  try {
    await db.insert(activityLogTable).values({ type, description, entityName });
  } catch {
    // Non-critical, don't throw
  }
}

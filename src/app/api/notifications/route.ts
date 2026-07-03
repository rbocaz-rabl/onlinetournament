import { NextResponse } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireUser } from "@/lib/session-helpers";

export async function GET() {
  const { error, session } = await requireUser();
  if (error) return error;

  const list = await db.query.notifications.findMany({
    where: eq(notifications.userId, session!.user.id),
    orderBy: [desc(notifications.createdAt)],
    limit: 50,
  });
  return NextResponse.json(list);
}

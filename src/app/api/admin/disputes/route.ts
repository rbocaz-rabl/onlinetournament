import { NextResponse } from "next/server";
import { db } from "@/db";
import { disputes } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/session-helpers";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const open = await db.query.disputes.findMany({
    where: eq(disputes.status, "OPEN"),
    orderBy: [desc(disputes.createdAt)],
  });
  return NextResponse.json(open);
}

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session-helpers";
import { db } from "@/db";
import { tournaments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const patchSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "IN_PROGRESS", "FINISHED", "CANCELLED"]).optional(),
  name: z.string().min(3).optional(),
  description: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const [updated] = await db
    .update(tournaments)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(tournaments.id, id))
    .returning();

  return NextResponse.json(updated);
}

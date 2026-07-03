import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { teams, teamMembers } from "@/db/schema";
import { requireAdmin } from "@/lib/session-helpers";

const createTeamSchema = z.object({
  name: z.string().min(1),
  tournamentId: z.string(),
  captainId: z.string().optional(),
  memberIds: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = createTeamSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { name, tournamentId, captainId, memberIds } = parsed.data;

  const [team] = await db.insert(teams).values({ name, tournamentId, captainId }).returning();

  const allMembers = new Set(memberIds);
  if (captainId) allMembers.add(captainId);
  if (allMembers.size > 0) {
    await db.insert(teamMembers).values([...allMembers].map((userId) => ({ teamId: team.id, userId })));
  }

  return NextResponse.json(team, { status: 201 });
}

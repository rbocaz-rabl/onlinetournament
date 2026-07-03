import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { participants, users, teams } from "@/db/schema";
import { requireAdmin } from "@/lib/session-helpers";
import { eq } from "drizzle-orm";

const addParticipantSchema = z.object({
  userId: z.string().optional(),
  teamId: z.string().optional(),
  seed: z.number().int().positive().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id: tournamentId } = await params;

  const body = await req.json();
  const parsed = addParticipantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { userId, teamId, seed } = parsed.data;

  if (!userId && !teamId) {
    return NextResponse.json({ error: "Debes indicar userId o teamId." }, { status: 400 });
  }

  let displayName = "";
  if (userId) {
    const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
    displayName = user.name ?? user.email;
  } else if (teamId) {
    const team = await db.query.teams.findFirst({ where: eq(teams.id, teamId) });
    if (!team) return NextResponse.json({ error: "Equipo no encontrado." }, { status: 404 });
    displayName = team.name;
  }

  const [created] = await db
    .insert(participants)
    .values({ tournamentId, userId, teamId, seed, displayName })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: tournamentId } = await params;
  const all = await db.query.participants.findMany({ where: eq(participants.tournamentId, tournamentId) });
  return NextResponse.json(all);
}

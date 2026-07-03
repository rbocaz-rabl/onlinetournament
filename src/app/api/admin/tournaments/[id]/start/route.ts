import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session-helpers";
import { startTournament } from "@/lib/tournament-engine";
import { db } from "@/db";
import { tournaments } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;

  const tournament = await db.query.tournaments.findFirst({ where: eq(tournaments.id, id) });
  if (!tournament) return NextResponse.json({ error: "Torneo no encontrado." }, { status: 404 });
  if (tournament.status === "IN_PROGRESS" || tournament.status === "FINISHED") {
    return NextResponse.json({ error: "El torneo ya fue iniciado." }, { status: 409 });
  }

  try {
    const matchCount = await startTournament(id);
    return NextResponse.json({ ok: true, matchCount });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

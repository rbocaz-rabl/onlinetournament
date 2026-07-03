import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { tournaments, participants, matches } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getStandingsForTournament } from "@/lib/tournament-engine";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tournament = await db.query.tournaments.findFirst({ where: eq(tournaments.slug, slug) });
  if (!tournament || tournament.status === "DRAFT") {
    return NextResponse.json({ error: "Torneo no encontrado." }, { status: 404 });
  }

  const [entrants, tMatches] = await Promise.all([
    db.query.participants.findMany({ where: eq(participants.tournamentId, tournament.id) }),
    db.query.matches.findMany({ where: eq(matches.tournamentId, tournament.id) }),
  ]);

  const standings =
    tournament.format === "ROUND_ROBIN" ? await getStandingsForTournament(tournament.id) : null;

  return NextResponse.json({ tournament, participants: entrants, matches: tMatches, standings });
}

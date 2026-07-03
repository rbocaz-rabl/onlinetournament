import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { disputes, matches } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session-helpers";
import { advanceMatch } from "@/lib/tournament-engine";
import { notify } from "@/lib/notify";

const resolveSchema = z.object({
  scoreA: z.number().int().min(0),
  scoreB: z.number().int().min(0),
  resolutionNote: z.string().min(1),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin();
  if (error) return error;
  const { id: disputeId } = await params;

  const dispute = await db.query.disputes.findFirst({ where: eq(disputes.id, disputeId) });
  if (!dispute) return NextResponse.json({ error: "Disputa no encontrada." }, { status: 404 });

  const body = await req.json();
  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { scoreA, scoreB, resolutionNote } = parsed.data;
  if (scoreA === scoreB) {
    return NextResponse.json({ error: "El resultado final no puede ser empate." }, { status: 400 });
  }

  const match = await db.query.matches.findFirst({ where: eq(matches.id, dispute.matchId) });
  if (!match) return NextResponse.json({ error: "Partido no encontrado." }, { status: 404 });

  const winnerId = scoreA > scoreB ? match.participantAId : match.participantBId;

  await db
    .update(matches)
    .set({ status: "RESOLVED", scoreA, scoreB, winnerId, updatedAt: new Date() })
    .where(eq(matches.id, match.id));

  await db
    .update(disputes)
    .set({
      status: "RESOLVED",
      resolvedById: session!.user.id,
      resolutionNote,
      resolvedScoreA: scoreA,
      resolvedScoreB: scoreB,
      resolvedAt: new Date(),
    })
    .where(eq(disputes.id, disputeId));

  await advanceMatch(match.id);

  const involved = await db.query.participants.findMany({
    where: (p, { or, eq }) => or(eq(p.id, match.participantAId ?? ""), eq(p.id, match.participantBId ?? "")),
  });
  for (const p of involved) {
    if (p.userId) {
      await notify({
        userId: p.userId,
        type: "DISPUTE_RESOLVED",
        title: "Se resolvió la disputa de tu partido",
        body: `Resultado final definido por el administrador: ${scoreA} - ${scoreB}.`,
        matchId: match.id,
        tournamentId: match.tournamentId,
      });
    }
  }

  return NextResponse.json({ ok: true });
}

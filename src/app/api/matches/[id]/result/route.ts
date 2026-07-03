import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { matches, matchResults, participants } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { requireUser } from "@/lib/session-helpers";
import { saveScreenshot } from "@/lib/storage";
import { advanceMatch } from "@/lib/tournament-engine";
import { notify } from "@/lib/notify";

/**
 * Reporte de resultado por un jugador/capitán. Regla de negocio confirmada:
 * el resultado se autoacepta al cargarse (no requiere confirmación del
 * rival). Cualquiera de los dos participantes puede reportarlo, con una
 * captura de pantalla obligatoria como evidencia. El rival puede luego
 * impugnarlo (ver /dispute) dentro de la ventana habilitada.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireUser();
  if (error) return error;
  const { id: matchId } = await params;

  const match = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!match) return NextResponse.json({ error: "Partido no encontrado." }, { status: 404 });
  if (!match.participantAId || !match.participantBId) {
    return NextResponse.json({ error: "El partido todavía no tiene ambos rivales definidos." }, { status: 400 });
  }
  if (match.status !== "PENDING") {
    return NextResponse.json({ error: "Este partido ya tiene un resultado cargado." }, { status: 409 });
  }

  // Verifica que quien reporta sea parte del partido (jugador o capitán del equipo).
  const userParticipants = await db.query.participants.findMany({
    where: or(eq(participants.id, match.participantAId), eq(participants.id, match.participantBId)),
  });
  const isInvolved = await userIsInvolvedInMatch(session!.user.id, userParticipants);
  if (!isInvolved) {
    return NextResponse.json({ error: "No formas parte de este partido." }, { status: 403 });
  }

  const form = await req.formData();
  const scoreA = Number(form.get("scoreA"));
  const scoreB = Number(form.get("scoreB"));
  const screenshot = form.get("screenshot");

  if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB) || scoreA === scoreB) {
    return NextResponse.json({ error: "Marcador inválido (no se permiten empates)." }, { status: 400 });
  }
  if (!(screenshot instanceof File) || screenshot.size === 0) {
    return NextResponse.json({ error: "Debes adjuntar una captura de pantalla." }, { status: 400 });
  }

  let screenshotUrl: string;
  try {
    screenshotUrl = await saveScreenshot(screenshot);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }

  const winnerId = scoreA > scoreB ? match.participantAId : match.participantBId;

  await db.insert(matchResults).values({
    matchId,
    reportedById: session!.user.id,
    scoreA,
    scoreB,
    screenshotUrl,
  });

  await db
    .update(matches)
    .set({ status: "PLAYED", scoreA, scoreB, winnerId, updatedAt: new Date() })
    .where(eq(matches.id, matchId));

  await advanceMatch(matchId);

  // Notifica al rival que no cargó el resultado.
  const rivalParticipant = userParticipants.find((p) => !isParticipantOwnedByUser(p, session!.user.id));
  if (rivalParticipant?.userId) {
    await notify({
      userId: rivalParticipant.userId,
      type: "RESULT_REPORTED",
      title: "Tu rival cargó un resultado",
      body: `Resultado: ${scoreA} - ${scoreB}. Revísalo; si no estás de acuerdo puedes impugnarlo.`,
      matchId,
      tournamentId: match.tournamentId,
    });
  }

  return NextResponse.json({ ok: true, winnerId });
}

async function userIsInvolvedInMatch(
  userId: string,
  ps: { id: string; userId: string | null; teamId: string | null }[]
) {
  for (const p of ps) {
    if (isParticipantOwnedByUser(p, userId)) return true;
    if (p.teamId) {
      const { teamMembers } = await import("@/db/schema");
      const { and, eq: eqOp } = await import("drizzle-orm");
      const membership = await db.query.teamMembers.findFirst({
        where: and(eqOp(teamMembers.teamId, p.teamId), eqOp(teamMembers.userId, userId)),
      });
      if (membership) return true;
    }
  }
  return false;
}

function isParticipantOwnedByUser(p: { userId: string | null }, userId: string) {
  return p.userId === userId;
}

import { db } from "@/db";
import { matches, participants, tournaments } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { generateBracket, type TournamentFormat } from "@/lib/bracket";
import { notify } from "@/lib/notify";

/**
 * Genera el cuadro/calendario de un torneo a partir de sus participantes
 * inscritos y lo persiste. Pasa el torneo a estado IN_PROGRESS.
 */
export async function startTournament(tournamentId: string) {
  const tournament = await db.query.tournaments.findFirst({
    where: eq(tournaments.id, tournamentId),
  });
  if (!tournament) throw new Error("Torneo no encontrado");

  const entrants = await db.query.participants.findMany({
    where: eq(participants.tournamentId, tournamentId),
    orderBy: (p, { asc }) => [asc(p.seed), asc(p.createdAt)],
  });
  if (entrants.length < 2) {
    throw new Error("Se necesitan al menos 2 participantes para iniciar el torneo.");
  }

  const plan = generateBracket(
    tournament.format as TournamentFormat,
    entrants.map((e) => e.id)
  );

  if (plan.length > 0) {
    await db.insert(matches).values(
      plan.map((m) => ({
        id: m.id,
        tournamentId,
        round: m.round,
        matchNumber: m.matchNumber,
        bracketSide: m.bracketSide,
        status: (m.status === "PLAYED" ? "PLAYED" : "PENDING") as "PLAYED" | "PENDING",
        participantAId: m.participantAId,
        participantBId: m.participantBId,
        winnerId: m.winnerId,
        nextMatchId: m.nextMatchId,
        nextMatchSlot: m.nextMatchSlot,
        loserNextMatchId: m.loserNextMatchId,
        loserNextSlot: m.loserNextSlot,
      }))
    );
  }

  await db.update(tournaments).set({ status: "IN_PROGRESS", updatedAt: new Date() }).where(eq(tournaments.id, tournamentId));

  // Notificar a los participantes con partido listo en la ronda 1.
  const round1 = plan.filter((m) => m.round === 1 && m.status === "PENDING");
  for (const m of round1) {
    for (const pId of [m.participantAId, m.participantBId]) {
      if (!pId) continue;
      const entrant = entrants.find((e) => e.id === pId);
      if (entrant?.userId) {
        await notify({
          userId: entrant.userId,
          type: "MATCH_READY",
          title: "Tu próximo partido está listo",
          body: `Ya puedes ver el cruce de la ronda 1 en "${tournament.name}".`,
          tournamentId,
          matchId: m.id,
        });
      }
    }
  }

  return plan.length;
}

/**
 * Propaga el resultado de un partido ya cerrado (status PLAYED o RESOLVED,
 * con winnerId definido) hacia el/los siguiente(s) cruce(s) del bracket.
 * También maneja el reset de la gran final en eliminación doble.
 */
export async function advanceMatch(matchId: string) {
  const match = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!match || !match.winnerId) return;

  const loserId =
    match.winnerId === match.participantAId ? match.participantBId : match.participantAId;

  if (match.nextMatchId && match.nextMatchSlot) {
    const field = match.nextMatchSlot === "A" ? { participantAId: match.winnerId } : { participantBId: match.winnerId };
    await db.update(matches).set(field).where(eq(matches.id, match.nextMatchId));
    await notifyMatchReadyIfComplete(match.nextMatchId);
  }

  if (match.loserNextMatchId && match.loserNextSlot && loserId) {
    const field = match.loserNextSlot === "A" ? { participantAId: loserId } : { participantBId: loserId };
    await db.update(matches).set(field).where(eq(matches.id, match.loserNextMatchId));
    await notifyMatchReadyIfComplete(match.loserNextMatchId);
  }

  // Reset de gran final: si quien viene de la llave de perdedores gana la
  // primera final, se juega una segunda final decisiva.
  if (match.bracketSide === "GRAND_FINAL" && match.winnerId === match.participantBId) {
    const existingReset = await db.query.matches.findFirst({
      where: and(eq(matches.tournamentId, match.tournamentId), eq(matches.bracketSide, "GRAND_FINAL")),
      orderBy: (m, { desc }) => [desc(m.round)],
    });
    if (existingReset?.id === match.id) {
      await db.insert(matches).values({
        tournamentId: match.tournamentId,
        round: match.round + 1,
        matchNumber: 1,
        bracketSide: "GRAND_FINAL",
        status: "PENDING",
        participantAId: match.participantAId,
        participantBId: match.participantBId,
      });
    }
  }

  // Si el partido no tiene siguiente cruce (final del torneo) y no hubo
  // reset pendiente, marcamos el torneo como finalizado.
  if (!match.nextMatchId) {
    const isFinalOfBracket =
      match.bracketSide === "SINGLE" ||
      match.bracketSide === "ROUND_ROBIN" ||
      (match.bracketSide === "GRAND_FINAL" && match.winnerId === match.participantAId);
    if (isFinalOfBracket) {
      const remaining = await db.query.matches.findMany({
        where: and(eq(matches.tournamentId, match.tournamentId)),
      });
      const allDone = remaining.every(
        (m) => m.status === "PLAYED" || m.status === "RESOLVED" || (m.status as string) === "CANCELLED_NO_ENTRANTS"
      );
      if (allDone) {
        await db.update(tournaments).set({ status: "FINISHED", updatedAt: new Date() }).where(eq(tournaments.id, match.tournamentId));
      }
    }
  }
}

async function notifyMatchReadyIfComplete(matchId: string) {
  const m = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!m || !m.participantAId || !m.participantBId) return;
  for (const pId of [m.participantAId, m.participantBId]) {
    const p = await db.query.participants.findFirst({ where: eq(participants.id, pId!) });
    if (p?.userId) {
      await notify({
        userId: p.userId,
        type: "MATCH_READY",
        title: "Tienes un nuevo partido",
        body: "Se definió tu próximo rival. Revisa el cuadro del torneo.",
        tournamentId: m.tournamentId,
        matchId: m.id,
      });
    }
  }
}

export async function getStandingsForTournament(tournamentId: string) {
  const entrants = await db.query.participants.findMany({ where: eq(participants.tournamentId, tournamentId) });
  const tMatches = await db.query.matches.findMany({ where: eq(matches.tournamentId, tournamentId) });
  const { computeStandings } = await import("@/lib/bracket");
  return computeStandings(
    entrants.map((e) => e.id),
    tMatches.map((m) => ({
      participantAId: m.participantAId,
      participantBId: m.participantBId,
      scoreA: m.scoreA,
      scoreB: m.scoreB,
      status: m.status,
    }))
  );
}

export async function getParticipantIdsForUser(userId: string): Promise<string[]> {
  const { teamMembers } = await import("@/db/schema");
  const direct = await db.query.participants.findMany({ where: eq(participants.userId, userId) });
  const memberships = await db.query.teamMembers.findMany({ where: eq(teamMembers.userId, userId) });
  const teamIds = memberships.map((m) => m.teamId);
  const viaTeam =
    teamIds.length > 0
      ? await db.query.participants.findMany({
          where: (p, { inArray }) => inArray(p.teamId, teamIds),
        })
      : [];
  return [...new Set([...direct.map((p) => p.id), ...viaTeam.map((p) => p.id)])];
}

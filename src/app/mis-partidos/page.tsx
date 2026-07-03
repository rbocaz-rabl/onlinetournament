import { auth } from "@/lib/auth";
import { db } from "@/db";
import { matches, tournaments, participants } from "@/db/schema";
import { getParticipantIdsForUser } from "@/lib/tournament-engine";
import { inArray, or } from "drizzle-orm";
import Link from "next/link";
import { MATCH_STATUS_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function MisPartidosPage() {
  const session = await auth();
  if (!session?.user) return null;

  const myParticipantIds = await getParticipantIdsForUser(session.user.id);

  const myMatches =
    myParticipantIds.length > 0
      ? await db.query.matches.findMany({
          where: or(inArray(matches.participantAId, myParticipantIds), inArray(matches.participantBId, myParticipantIds)),
          orderBy: (m, { desc }) => [desc(m.updatedAt)],
        })
      : [];

  const tournamentIds = [...new Set(myMatches.map((m) => m.tournamentId))];
  const tournamentsList =
    tournamentIds.length > 0
      ? await db.query.tournaments.findMany({ where: inArray(tournaments.id, tournamentIds) })
      : [];
  const tournamentById = new Map(tournamentsList.map((t) => [t.id, t]));

  const participantIds = [
    ...new Set(myMatches.flatMap((m) => [m.participantAId, m.participantBId]).filter(Boolean) as string[]),
  ];
  const participantsList =
    participantIds.length > 0
      ? await db.query.participants.findMany({ where: inArray(participants.id, participantIds) })
      : [];
  const nameById = new Map(participantsList.map((p) => [p.id, p.displayName]));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold">Mis partidos</h1>

      {myMatches.length === 0 ? (
        <p className="text-foreground-muted">Todavía no tienes partidos asignados.</p>
      ) : (
        <div className="card divide-y divide-border-subtle">
          {myMatches.map((m) => {
            const t = tournamentById.get(m.tournamentId);
            return (
              <Link
                key={m.id}
                href={`/partidos/${m.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-background-elevated"
              >
                <div>
                  <p className="text-xs text-foreground-muted">{t?.name}</p>
                  <p className="font-medium">
                    {nameById.get(m.participantAId ?? "") ?? "Por definir"} vs{" "}
                    {nameById.get(m.participantBId ?? "") ?? "Por definir"}
                  </p>
                </div>
                <span className="text-xs text-foreground-muted">{MATCH_STATUS_LABELS[m.status]}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

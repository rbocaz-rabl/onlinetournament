import { db } from "@/db";
import { disputes, matches, participants, tournaments } from "@/db/schema";
import { eq } from "drizzle-orm";
import ResolveDisputeForm from "@/components/admin/ResolveDisputeForm";

export const dynamic = "force-dynamic";

export default async function DisputasPage() {
  const open = await db.query.disputes.findMany({
    where: eq(disputes.status, "OPEN"),
    orderBy: (d, { desc }) => [desc(d.createdAt)],
  });

  const enriched = await Promise.all(
    open.map(async (d) => {
      const match = await db.query.matches.findFirst({ where: eq(matches.id, d.matchId) });
      const tournament = match ? await db.query.tournaments.findFirst({ where: eq(tournaments.id, match.tournamentId) }) : null;
      const a = match?.participantAId
        ? await db.query.participants.findFirst({ where: eq(participants.id, match.participantAId) })
        : null;
      const b = match?.participantBId
        ? await db.query.participants.findFirst({ where: eq(participants.id, match.participantBId) })
        : null;
      return { dispute: d, match, tournament, a, b };
    })
  );

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Disputas abiertas</h1>
      {enriched.length === 0 && (
        <p className="text-foreground-muted">No hay disputas pendientes. 🎉</p>
      )}
      <div className="flex flex-col gap-5">
        {enriched.map(({ dispute, match, tournament, a, b }) => (
          <div key={dispute.id} className="card p-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-medium">
                {tournament?.name} — {a?.displayName ?? "?"} vs {b?.displayName ?? "?"}
              </p>
              <span className="text-xs text-foreground-muted">
                Marcador reportado: {match?.scoreA} - {match?.scoreB}
              </span>
            </div>
            <p className="text-sm text-foreground-muted">
              <span className="font-medium text-foreground">Motivo: </span>
              {dispute.reason}
            </p>
            {dispute.screenshotUrl && (
              <a
                href={dispute.screenshotUrl}
                target="_blank"
                className="mt-2 inline-block text-xs text-accent underline"
              >
                Ver captura adjunta de la impugnación
              </a>
            )}
            <ResolveDisputeForm disputeId={dispute.id} />
          </div>
        ))}
      </div>
    </div>
  );
}

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { matches, tournaments, participants, matchResults, disputes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import ReportResultForm from "@/components/ReportResultForm";
import DisputeForm from "@/components/DisputeForm";
import StatusBadge from "@/components/StatusBadge";
import { MATCH_STATUS_LABELS } from "@/lib/labels";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

async function userOwnsParticipant(userId: string, participantId: string | null): Promise<boolean> {
  if (!participantId) return false;
  const p = await db.query.participants.findFirst({ where: eq(participants.id, participantId) });
  if (!p) return false;
  if (p.userId === userId) return true;
  if (p.teamId) {
    const membership = await db.query.teamMembers.findFirst({
      where: (tm, { and, eq: eqOp }) => and(eqOp(tm.teamId, p.teamId!), eqOp(tm.userId, userId)),
    });
    return !!membership;
  }
  return false;
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=/partidos/${id}`);

  const match = await db.query.matches.findFirst({ where: eq(matches.id, id) });
  if (!match) notFound();

  const tournament = await db.query.tournaments.findFirst({ where: eq(tournaments.id, match.tournamentId) });
  const [a, b] = await Promise.all([
    match.participantAId ? db.query.participants.findFirst({ where: eq(participants.id, match.participantAId) }) : null,
    match.participantBId ? db.query.participants.findFirst({ where: eq(participants.id, match.participantBId) }) : null,
  ]);

  const [involvedA, involvedB] = await Promise.all([
    userOwnsParticipant(session.user.id, match.participantAId),
    userOwnsParticipant(session.user.id, match.participantBId),
  ]);
  const isInvolved = involvedA || involvedB;

  const results = await db.query.matchResults.findMany({ where: eq(matchResults.matchId, id) });
  const openDispute = await db.query.disputes.findFirst({ where: eq(disputes.matchId, id) });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <p className="mb-1 text-xs uppercase tracking-wide text-foreground-muted">{tournament?.name}</p>
      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-2xl font-bold">
          {a?.displayName ?? "Por definir"} <span className="text-foreground-muted">vs</span> {b?.displayName ?? "Por definir"}
        </h1>
        <StatusBadge status={match.status} />
      </div>

      <div className="card mb-6 p-6">
        <div className="flex items-center justify-between text-lg font-semibold">
          <span className={match.winnerId === match.participantAId ? "text-success" : ""}>{a?.displayName ?? "—"}</span>
          <span className="tabular-nums">
            {match.scoreA ?? "–"} : {match.scoreB ?? "–"}
          </span>
          <span className={match.winnerId === match.participantBId ? "text-success" : ""}>{b?.displayName ?? "—"}</span>
        </div>
      </div>

      {match.status === "DISPUTED" && (
        <div className="card mb-6 flex items-start gap-3 border-warning/30 p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <div>
            <p className="font-medium text-warning">Resultado en disputa</p>
            <p className="text-sm text-foreground-muted">
              {openDispute?.reason} Un administrador revisará la evidencia y definirá el resultado final.
            </p>
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-foreground-muted">Evidencia cargada</h2>
          <div className="flex flex-wrap gap-3">
            {results.map((r) => (
              <a
                key={r.id}
                href={r.screenshotUrl}
                target="_blank"
                className="overflow-hidden rounded-lg border border-border-subtle transition hover:border-accent/50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.screenshotUrl} alt="Captura del resultado" className="h-32 w-48 object-cover" />
              </a>
            ))}
          </div>
        </div>
      )}

      {!isInvolved && (
        <p className="text-sm text-foreground-muted">Solo los participantes de este partido pueden reportar o impugnar resultados.</p>
      )}

      {isInvolved && match.status === "PENDING" && a && b && (
        <ReportResultForm matchId={match.id} aName={a.displayName} bName={b.displayName} />
      )}

      {isInvolved && match.status === "PENDING" && (!a || !b) && (
        <p className="text-sm text-foreground-muted">Este cruce todavía espera que se defina tu rival.</p>
      )}

      {isInvolved && match.status === "PLAYED" && <DisputeForm matchId={match.id} />}

      {match.status === "RESOLVED" && (
        <p className="text-sm text-foreground-muted">
          {MATCH_STATUS_LABELS[match.status]}: el resultado final fue definido por un administrador.
        </p>
      )}
    </div>
  );
}

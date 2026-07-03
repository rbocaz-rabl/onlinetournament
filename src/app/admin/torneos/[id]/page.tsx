import { db } from "@/db";
import { tournaments, participants, matches } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import BracketView from "@/components/BracketView";
import AddParticipantForm from "@/components/admin/AddParticipantForm";
import TournamentActions from "@/components/admin/TournamentActions";
import { FORMAT_LABELS, MODE_LABELS } from "@/lib/labels";
import { ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminTournamentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournament = await db.query.tournaments.findFirst({ where: eq(tournaments.id, id) });
  if (!tournament) notFound();

  const [entrants, allUsers, tMatches] = await Promise.all([
    db.query.participants.findMany({ where: eq(participants.tournamentId, id) }),
    db.query.users.findMany(),
    db.query.matches.findMany({ where: eq(matches.tournamentId, id) }),
  ]);

  const enrolledUserIds = new Set(entrants.map((e) => e.userId).filter(Boolean));
  const availableUsers = allUsers
    .filter((u) => !enrolledUserIds.has(u.id))
    .map((u) => ({ id: u.id, email: u.email, name: u.name }));

  const names = new Map(entrants.map((e) => [e.id, e.displayName]));

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <StatusBadge status={tournament.status} />
            <span className="text-xs text-foreground-muted">
              {FORMAT_LABELS[tournament.format]} · {MODE_LABELS[tournament.mode]}
            </span>
          </div>
          <h1 className="text-2xl font-bold">{tournament.name}</h1>
        </div>
        <Link
          href={`/torneos/${tournament.slug}`}
          target="_blank"
          className="flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-2 text-sm text-foreground-muted hover:border-accent/50"
        >
          Ver página pública <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="card mb-8 p-6">
        <TournamentActions tournamentId={tournament.id} status={tournament.status} canStart={entrants.length >= 2} />
      </div>

      {tournament.status === "DRAFT" || tournament.status === "PUBLISHED" ? (
        <div className="card mb-8 p-6">
          <h2 className="mb-4 text-sm font-semibold">
            Participantes inscritos ({entrants.length})
          </h2>
          <ul className="mb-5 flex flex-wrap gap-2">
            {entrants.map((e) => (
              <li key={e.id} className="rounded-full bg-background-elevated px-3 py-1.5 text-sm">
                {e.displayName}
              </li>
            ))}
            {entrants.length === 0 && <p className="text-sm text-foreground-muted">Todavía no hay inscritos.</p>}
          </ul>
          {tournament.mode === "INDIVIDUAL" ? (
            <AddParticipantForm tournamentId={tournament.id} users={availableUsers} />
          ) : (
            <p className="text-sm text-foreground-muted">
              Este torneo es por equipos. Crea equipos desde{" "}
              <Link href="/admin/usuarios" className="text-accent underline">
                Usuarios
              </Link>{" "}
              y agrégalos vía API (gestión de equipos avanzada — próximamente en esta UI).
            </p>
          )}
        </div>
      ) : (
        <div className="mb-8">
          <h2 className="mb-4 text-sm font-semibold text-foreground-muted">
            Cuadro del torneo ({entrants.length} participantes)
          </h2>
          <BracketView matches={tMatches} names={names} format={tournament.format} />
        </div>
      )}
    </div>
  );
}

import { db } from "@/db";
import { tournaments, participants, matches } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import BracketView from "@/components/BracketView";
import StandingsTable from "@/components/StandingsTable";
import { FORMAT_LABELS, MODE_LABELS } from "@/lib/labels";
import { getStandingsForTournament } from "@/lib/tournament-engine";
import { Users, Swords, Calendar } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TournamentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tournament = await db.query.tournaments.findFirst({ where: eq(tournaments.slug, slug) });
  if (!tournament || tournament.status === "DRAFT") notFound();

  const [entrants, tMatches] = await Promise.all([
    db.query.participants.findMany({ where: eq(participants.tournamentId, tournament.id) }),
    db.query.matches.findMany({ where: eq(matches.tournamentId, tournament.id) }),
  ]);

  const names = new Map(entrants.map((e) => [e.id, e.displayName]));
  const standings =
    tournament.format === "ROUND_ROBIN" && tMatches.length > 0
      ? await getStandingsForTournament(tournament.id)
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <StatusBadge status={tournament.status} />
          <span className="text-xs uppercase tracking-wide text-foreground-muted">{tournament.discipline}</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{tournament.name}</h1>
        {tournament.description && (
          <p className="mt-2 max-w-2xl text-foreground-muted">{tournament.description}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-foreground-muted">
          <span className="inline-flex items-center gap-1.5">
            <Swords className="h-4 w-4" /> {FORMAT_LABELS[tournament.format] ?? tournament.format}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4" /> {MODE_LABELS[tournament.mode] ?? tournament.mode} · {entrants.length} inscritos
          </span>
          {tournament.startDate && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {new Date(tournament.startDate).toLocaleDateString("es-CL", { dateStyle: "long" })}
            </span>
          )}
        </div>
      </div>

      {tournament.status === "PUBLISHED" && (
        <div className="card mb-8 p-6 text-center text-foreground-muted">
          Las inscripciones están abiertas. El cuadro se generará cuando el administrador inicie el torneo.
        </div>
      )}

      {standings && (
        <div className="mb-10">
          <h2 className="mb-3 text-lg font-semibold">Tabla de posiciones</h2>
          <StandingsTable standings={standings} names={names} />
        </div>
      )}

      {(tournament.status === "IN_PROGRESS" || tournament.status === "FINISHED") && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">
            {tournament.format === "ROUND_ROBIN" ? "Calendario de partidos" : "Cuadro del torneo"}
          </h2>
          <BracketView matches={tMatches} names={names} format={tournament.format} />
        </div>
      )}
    </div>
  );
}

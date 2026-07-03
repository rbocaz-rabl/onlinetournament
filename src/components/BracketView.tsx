import MatchCard from "./MatchCard";

export interface BracketMatch {
  id: string;
  round: number;
  matchNumber: number;
  bracketSide: string;
  status: string;
  participantAId: string | null;
  participantBId: string | null;
  winnerId: string | null;
  scoreA: number | null;
  scoreB: number | null;
}

function participantName(id: string | null, names: Map<string, string>): string {
  if (!id) return "Por definir";
  return names.get(id) ?? "—";
}

function Column({ title, matches, names }: { title: string; matches: BracketMatch[]; names: Map<string, string> }) {
  return (
    <div className="flex min-w-[14rem] flex-col">
      <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-foreground-muted">
        {title}
      </p>
      <div className="flex h-full flex-col justify-around gap-4">
        {matches.map((m) => (
          <MatchCard
            key={m.id}
            matchId={m.id}
            a={{ id: m.participantAId, name: participantName(m.participantAId, names) }}
            b={{ id: m.participantBId, name: participantName(m.participantBId, names) }}
            scoreA={m.scoreA}
            scoreB={m.scoreB}
            winnerId={m.winnerId}
            status={m.status}
          />
        ))}
      </div>
    </div>
  );
}

function BracketSection({
  title,
  matches,
  names,
}: {
  title: string;
  matches: BracketMatch[];
  names: Map<string, string>;
}) {
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-foreground-muted">{title}</h3>
      <div className="scrollbar-thin flex gap-8 overflow-x-auto pb-4">
        {rounds.map((r) => (
          <Column
            key={r}
            title={`Ronda ${r}`}
            matches={matches.filter((m) => m.round === r).sort((a, b) => a.matchNumber - b.matchNumber)}
            names={names}
          />
        ))}
      </div>
    </div>
  );
}

export default function BracketView({
  matches,
  names,
  format,
}: {
  matches: BracketMatch[];
  names: Map<string, string>;
  format: string;
}) {
  if (matches.length === 0) {
    return (
      <div className="card p-8 text-center text-foreground-muted">
        El cuadro todavía no se ha generado. Vuelve cuando el torneo esté en curso.
      </div>
    );
  }

  if (format === "DOUBLE_ELIMINATION") {
    const winners = matches.filter((m) => m.bracketSide === "WINNERS");
    const losers = matches.filter((m) => m.bracketSide === "LOSERS");
    const grandFinal = matches.filter((m) => m.bracketSide === "GRAND_FINAL").sort((a, b) => a.round - b.round);

    return (
      <div className="space-y-10">
        <BracketSection title="Llave de ganadores" matches={winners} names={names} />
        <BracketSection title="Llave de perdedores" matches={losers} names={names} />
        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground-muted">Gran final</h3>
          <div className="flex gap-8">
            {grandFinal.map((m, i) => (
              <Column key={m.id} title={i === 0 ? "Final" : "Final (reset)"} matches={[m]} names={names} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // SINGLE_ELIMINATION
  return <BracketSection title="Cuadro" matches={matches} names={names} />;
}

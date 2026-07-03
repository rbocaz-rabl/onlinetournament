import type { StandingRow } from "@/lib/bracket";

export default function StandingsTable({
  standings,
  names,
}: {
  standings: StandingRow[];
  names: Map<string, string>;
}) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-foreground-muted">
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Participante</th>
            <th className="px-4 py-3 text-center">PJ</th>
            <th className="px-4 py-3 text-center">G</th>
            <th className="px-4 py-3 text-center">P</th>
            <th className="px-4 py-3 text-center">Dif</th>
            <th className="px-4 py-3 text-center">Pts</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((row, i) => (
            <tr key={row.participantId} className="border-b border-border-subtle/50 last:border-0">
              <td className="px-4 py-3 text-foreground-muted">{i + 1}</td>
              <td className="px-4 py-3 font-medium">{names.get(row.participantId) ?? "—"}</td>
              <td className="px-4 py-3 text-center tabular-nums">{row.played}</td>
              <td className="px-4 py-3 text-center tabular-nums text-success">{row.wins}</td>
              <td className="px-4 py-3 text-center tabular-nums text-danger">{row.losses}</td>
              <td className="px-4 py-3 text-center tabular-nums">{row.diff > 0 ? `+${row.diff}` : row.diff}</td>
              <td className="px-4 py-3 text-center font-semibold tabular-nums">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

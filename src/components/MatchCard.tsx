import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle } from "lucide-react";
import { MATCH_STATUS_LABELS } from "@/lib/labels";

export interface MatchCardParticipant {
  id: string | null;
  name: string;
}

export default function MatchCard({
  matchId,
  a,
  b,
  scoreA,
  scoreB,
  winnerId,
  status,
  clickable = true,
}: {
  matchId: string;
  a: MatchCardParticipant;
  b: MatchCardParticipant;
  scoreA: number | null;
  scoreB: number | null;
  winnerId: string | null;
  status: string;
  clickable?: boolean;
}) {
  const Row = ({ p, score }: { p: MatchCardParticipant; score: number | null }) => (
    <div
      className={clsx(
        "flex items-center justify-between gap-2 px-3 py-1.5 text-sm",
        winnerId && p.id === winnerId && "font-semibold text-success",
        winnerId && p.id && p.id !== winnerId && "text-foreground-muted"
      )}
    >
      <span className="truncate">{p.name}</span>
      <span className="tabular-nums text-xs text-foreground-muted">{score ?? "–"}</span>
    </div>
  );

  const content = (
    <div className="w-56 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-background-card transition hover:border-accent/50">
      <Row p={a} score={scoreA} />
      <div className="h-px bg-border-subtle" />
      <Row p={b} score={scoreB} />
      {status !== "PENDING" && (
        <div className="flex items-center gap-1 border-t border-border-subtle px-3 py-1 text-[11px] text-foreground-muted">
          {status === "DISPUTED" && <AlertTriangle className="h-3 w-3 text-warning" />}
          {MATCH_STATUS_LABELS[status] ?? status}
        </div>
      )}
    </div>
  );

  if (!clickable) return content;
  return <Link href={`/partidos/${matchId}`}>{content}</Link>;
}

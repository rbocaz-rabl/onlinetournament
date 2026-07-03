import Link from "next/link";
import { Users, Swords } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { FORMAT_LABELS, MODE_LABELS } from "@/lib/labels";

export interface TournamentCardData {
  id: string;
  name: string;
  slug: string;
  discipline: string;
  format: string;
  mode: string;
  status: string;
  bannerUrl?: string | null;
}

export default function TournamentCard({ t }: { t: TournamentCardData }) {
  return (
    <Link
      href={`/torneos/${t.slug}`}
      className="card group relative overflow-hidden p-5 transition hover:border-accent/50 hover:shadow-[0_0_0_1px_rgba(124,92,255,0.3)]"
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-foreground-muted">{t.discipline}</p>
          <h3 className="mt-1 text-lg font-semibold leading-snug group-hover:text-accent transition">
            {t.name}
          </h3>
        </div>
        <StatusBadge status={t.status} />
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-muted">
        <span className="inline-flex items-center gap-1">
          <Swords className="h-3.5 w-3.5" /> {FORMAT_LABELS[t.format] ?? t.format}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5" /> {MODE_LABELS[t.mode] ?? t.mode}
        </span>
      </div>
    </Link>
  );
}

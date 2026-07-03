import { db } from "@/db";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { FORMAT_LABELS } from "@/lib/labels";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminTorneosPage() {
  const all = await db.query.tournaments.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Torneos</h1>
        <Link
          href="/admin/torneos/nuevo"
          className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> Nuevo torneo
        </Link>
      </div>

      <div className="card divide-y divide-border-subtle">
        {all.map((t) => (
          <Link
            key={t.id}
            href={`/admin/torneos/${t.id}`}
            className="flex items-center justify-between px-5 py-4 transition hover:bg-background-elevated"
          >
            <div>
              <p className="font-medium">{t.name}</p>
              <p className="text-xs text-foreground-muted">{FORMAT_LABELS[t.format] ?? t.format}</p>
            </div>
            <StatusBadge status={t.status} />
          </Link>
        ))}
        {all.length === 0 && (
          <p className="px-5 py-10 text-center text-foreground-muted">Todavía no has creado torneos.</p>
        )}
      </div>
    </div>
  );
}

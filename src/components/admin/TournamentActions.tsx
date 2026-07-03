"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function TournamentActions({
  tournamentId,
  status,
  canStart,
}: {
  tournamentId: string;
  status: string;
  canStart: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function publish() {
    setLoading("publish");
    await fetch(`/api/admin/tournaments/${tournamentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PUBLISHED" }),
    });
    setLoading(null);
    router.refresh();
  }

  async function start() {
    setLoading("start");
    setError(null);
    const res = await fetch(`/api/admin/tournaments/${tournamentId}/start`, { method: "POST" });
    setLoading(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "No se pudo iniciar el torneo.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {status === "DRAFT" && (
        <button
          onClick={publish}
          disabled={loading === "publish"}
          className="rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium transition hover:border-accent/50 disabled:opacity-50"
        >
          {loading === "publish" ? "Publicando…" : "Publicar inscripciones"}
        </button>
      )}
      {(status === "PUBLISHED" || status === "DRAFT") && (
        <button
          onClick={start}
          disabled={loading === "start" || !canStart}
          title={!canStart ? "Necesitas al menos 2 participantes" : undefined}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading === "start" ? "Generando cuadro…" : "Iniciar torneo (generar cuadro)"}
        </button>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

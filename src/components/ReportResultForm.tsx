"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReportResultForm({
  matchId,
  aName,
  bName,
}: {
  matchId: string;
  aName: string;
  bName: string;
}) {
  const router = useRouter();
  const [scoreA, setScoreA] = useState("");
  const [scoreB, setScoreB] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Adjunta una captura de pantalla como evidencia.");
      return;
    }
    setLoading(true);
    setError(null);
    const fd = new FormData();
    fd.set("scoreA", scoreA);
    fd.set("scoreB", scoreB);
    fd.set("screenshot", file);

    const res = await fetch(`/api/matches/${matchId}/result`, { method: "POST", body: fd });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "No se pudo cargar el resultado.");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card flex flex-col gap-4 p-6">
      <h2 className="text-sm font-semibold">Cargar resultado</h2>
      <p className="text-xs text-foreground-muted">
        El resultado se acepta de inmediato. Si tu rival no está de acuerdo, podrá impugnarlo y un
        administrador revisará ambas capturas.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs text-foreground-muted">{aName}</label>
          <input
            type="number"
            required
            min={0}
            value={scoreA}
            onChange={(e) => setScoreA(e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-foreground-muted">{bName}</label>
          <input
            type="number"
            required
            min={0}
            value={scoreB}
            onChange={(e) => setScoreB(e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-foreground-muted">Captura de pantalla (obligatoria)</label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-white"
        />
      </div>

      {error && <p className="text-xs text-danger">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="self-start rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Enviando…" : "Cargar resultado"}
      </button>
    </form>
  );
}

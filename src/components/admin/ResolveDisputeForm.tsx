"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ResolveDisputeForm({ disputeId }: { disputeId: string }) {
  const router = useRouter();
  const [scoreA, setScoreA] = useState("");
  const [scoreB, setScoreB] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/admin/disputes/${disputeId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scoreA: Number(scoreA), scoreB: Number(scoreB), resolutionNote: note }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error?.formErrors?.[0] ?? data.error ?? "No se pudo resolver la disputa.");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2 border-t border-border-subtle pt-3">
      <div className="flex gap-2">
        <input
          type="number"
          placeholder="Marcador A"
          required
          value={scoreA}
          onChange={(e) => setScoreA(e.target.value)}
          className="w-28 rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          placeholder="Marcador B"
          required
          value={scoreB}
          onChange={(e) => setScoreB(e.target.value)}
          className="w-28 rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>
      <textarea
        placeholder="Nota de resolución (qué se decidió y por qué)"
        required
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        className="rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="self-start rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Resolviendo…" : "Resolver disputa"}
      </button>
    </form>
  );
}

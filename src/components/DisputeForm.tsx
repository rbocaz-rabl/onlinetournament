"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DisputeForm({ matchId }: { matchId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData();
    fd.set("reason", reason);
    if (file) fd.set("screenshot", file);

    const res = await fetch(`/api/matches/${matchId}/dispute`, { method: "POST", body: fd });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "No se pudo enviar la impugnación.");
      return;
    }
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border border-danger/40 px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger/10"
      >
        No estoy de acuerdo con este resultado
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card flex flex-col gap-3 p-6">
      <h2 className="text-sm font-semibold">Impugnar resultado</h2>
      <textarea
        required
        placeholder="Explica por qué el resultado cargado es incorrecto"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={3}
        className="rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
      />
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-white"
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Enviando…" : "Enviar impugnación"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-border-subtle px-4 py-2 text-sm text-foreground-muted"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

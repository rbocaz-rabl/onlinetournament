"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface UserOption {
  id: string;
  email: string;
  name: string | null;
}

export default function AddParticipantForm({
  tournamentId,
  users,
}: {
  tournamentId: string;
  users: UserOption[];
}) {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/admin/tournaments/${tournamentId}/participants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "No se pudo agregar el participante.");
      return;
    }
    setUserId("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
      <select
        value={userId}
        onChange={(e) => setUserId(e.target.value)}
        className="flex-1 rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
      >
        <option value="">Selecciona un usuario…</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name ? `${u.name} (${u.email})` : u.email}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={loading || !userId}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Agregando…" : "Agregar"}
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </form>
  );
}

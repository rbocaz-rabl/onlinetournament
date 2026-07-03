"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateTournamentForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    discipline: "",
    description: "",
    format: "SINGLE_ELIMINATION",
    mode: "INDIVIDUAL",
  });

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/tournaments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error?.formErrors?.[0] ?? "No se pudo crear el torneo.");
      return;
    }
    const created = await res.json();
    router.push(`/admin/torneos/${created.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="card flex max-w-xl flex-col gap-4 p-6">
      <div>
        <label className="mb-1 block text-xs font-medium text-foreground-muted">Nombre del torneo</label>
        <input
          required
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
          placeholder="Copa Verano LoL 2026"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-foreground-muted">Disciplina / juego</label>
        <input
          required
          value={form.discipline}
          onChange={(e) => set("discipline", e.target.value)}
          className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
          placeholder="League of Legends, Fútbol 5, Pádel…"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-foreground-muted">Descripción (opcional)</label>
        <textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-foreground-muted">Formato</label>
          <select
            value={form.format}
            onChange={(e) => set("format", e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="SINGLE_ELIMINATION">Eliminación simple</option>
            <option value="DOUBLE_ELIMINATION">Eliminación doble</option>
            <option value="ROUND_ROBIN">Liga (todos contra todos)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-foreground-muted">Modalidad</label>
          <select
            value={form.mode}
            onChange={(e) => set("mode", e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-background-elevated px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="INDIVIDUAL">Individual</option>
            <option value="TEAM">Equipos</option>
          </select>
        </div>
      </div>

      {error && <p className="text-xs text-danger">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Creando…" : "Crear torneo (borrador)"}
      </button>
    </form>
  );
}

import { db } from "@/db";
import { disputes } from "@/db/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const [allUsers, allTournaments, openDisputes] = await Promise.all([
    db.query.users.findMany(),
    db.query.tournaments.findMany(),
    db.query.disputes.findMany({ where: eq(disputes.status, "OPEN") }),
  ]);

  const inProgress = allTournaments.filter((t) => t.status === "IN_PROGRESS").length;

  const stats = [
    { label: "Usuarios", value: allUsers.length, href: "/admin/usuarios" },
    { label: "Torneos", value: allTournaments.length, href: "/admin/torneos" },
    { label: "Torneos en curso", value: inProgress, href: "/admin/torneos" },
    { label: "Disputas abiertas", value: openDisputes.length, href: "/admin/disputas" },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Resumen</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card p-5 transition hover:border-accent/50">
            <p className="text-3xl font-bold">{s.value}</p>
            <p className="mt-1 text-sm text-foreground-muted">{s.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

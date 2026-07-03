import { db } from "@/db";
import { tournaments } from "@/db/schema";
import { ne, desc } from "drizzle-orm";
import TournamentCard from "@/components/TournamentCard";
import { Trophy } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  const list = await db.query.tournaments.findMany({
    where: ne(tournaments.status, "DRAFT"),
    orderBy: [desc(tournaments.createdAt)],
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <section className="mb-12 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10">
          <Trophy className="h-7 w-7 text-accent" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Torneos <span className="gradient-text">online</span>, sin fricción
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-foreground-muted">
          Brackets en vivo, resultados cargados por los propios jugadores con evidencia,
          y disputas resueltas por el organizador. Todo público, sin necesidad de iniciar sesión para mirar.
        </p>
      </section>

      {list.length === 0 ? (
        <div className="card mx-auto max-w-md p-8 text-center text-foreground-muted">
          Todavía no hay torneos publicados. Vuelve pronto.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <TournamentCard key={t.id} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}

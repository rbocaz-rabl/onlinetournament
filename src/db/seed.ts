/**
 * Datos de ejemplo para probar la plataforma localmente.
 * Requiere DATABASE_URL apuntando a una base Postgres real y el esquema ya
 * aplicado (`npm run db:push`).
 *
 * Uso: npm run db:seed
 */
import { db } from "./index";
import { users, tournaments, participants } from "./schema";
import { startTournament } from "@/lib/tournament-engine";

async function main() {
  console.log("Sembrando datos de ejemplo…");

  const [admin] = await db
    .insert(users)
    .values({ email: "admin@torneohub.dev", name: "Admin Demo", role: "ADMIN" })
    .onConflictDoNothing()
    .returning();

  const playerNames = ["Ana", "Bruno", "Camila", "Diego", "Elena", "Franco", "Gaby", "Hugo"];
  const players = [];
  for (const name of playerNames) {
    const [p] = await db
      .insert(users)
      .values({ email: `${name.toLowerCase()}@torneohub.dev`, name, role: "PLAYER" })
      .onConflictDoNothing()
      .returning();
    if (p) players.push(p);
  }

  const adminUser = admin ?? (await db.query.users.findFirst());
  if (!adminUser) throw new Error("No se pudo crear/encontrar el usuario admin.");

  const [tournament] = await db
    .insert(tournaments)
    .values({
      name: "Copa Demo — Eliminación simple",
      slug: `copa-demo-${Date.now()}`,
      description: "Torneo de ejemplo generado por el script de seed.",
      discipline: "Demo",
      format: "SINGLE_ELIMINATION",
      mode: "INDIVIDUAL",
      status: "PUBLISHED",
      createdById: adminUser.id,
    })
    .returning();

  const allPlayers = players.length > 0 ? players : await db.query.users.findMany();
  for (const p of allPlayers.slice(0, 8)) {
    await db.insert(participants).values({
      tournamentId: tournament.id,
      userId: p.id,
      displayName: p.name ?? p.email,
    });
  }

  await startTournament(tournament.id);

  console.log("Listo. Torneo de ejemplo:", tournament.slug);
  console.log("Usuario admin:", adminUser.email, "→ agrégate como admin real editando tu propio correo en la tabla user.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

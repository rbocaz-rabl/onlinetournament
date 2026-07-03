import { NextResponse } from "next/server";
import { db } from "@/db";
import { tournaments } from "@/db/schema";
import { desc, ne } from "drizzle-orm";

// Listado público: no incluye torneos en estado DRAFT.
export async function GET() {
  const all = await db.query.tournaments.findMany({
    where: ne(tournaments.status, "DRAFT"),
    orderBy: [desc(tournaments.createdAt)],
  });
  return NextResponse.json(all);
}

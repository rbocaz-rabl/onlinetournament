import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { tournaments } from "@/db/schema";
import { requireAdmin } from "@/lib/session-helpers";
import { desc } from "drizzle-orm";

const createTournamentSchema = z.object({
  name: z.string().min(3),
  description: z.string().optional(),
  discipline: z.string().min(1),
  format: z.enum(["SINGLE_ELIMINATION", "DOUBLE_ELIMINATION", "ROUND_ROBIN"]),
  mode: z.enum(["INDIVIDUAL", "TEAM"]),
  teamSize: z.number().int().positive().optional(),
  registrationDeadline: z.string().datetime().optional(),
  startDate: z.string().datetime().optional(),
  bannerUrl: z.string().url().optional(),
});

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 7)
  );
}

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const all = await db.query.tournaments.findMany({ orderBy: [desc(tournaments.createdAt)] });
  return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = createTournamentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;

  const [created] = await db
    .insert(tournaments)
    .values({
      name: data.name,
      slug: slugify(data.name),
      description: data.description,
      discipline: data.discipline,
      format: data.format,
      mode: data.mode,
      teamSize: data.teamSize,
      bannerUrl: data.bannerUrl,
      registrationDeadline: data.registrationDeadline ? new Date(data.registrationDeadline) : undefined,
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      createdById: session!.user.id,
      status: "DRAFT",
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/session-helpers";
import { desc } from "drizzle-orm";

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).optional(),
  role: z.enum(["ADMIN", "PLAYER"]).default("PLAYER"),
});

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const all = await db.query.users.findMany({ orderBy: [desc(users.createdAt)] });
  return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { email, name, role } = parsed.data;
  const [created] = await db
    .insert(users)
    .values({ email: email.toLowerCase(), name, role, invitedBy: session!.user.id })
    .onConflictDoNothing()
    .returning();

  if (!created) {
    return NextResponse.json({ error: "Ya existe un usuario con ese correo." }, { status: 409 });
  }

  return NextResponse.json(created, { status: 201 });
}

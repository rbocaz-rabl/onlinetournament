import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { matches, disputes, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session-helpers";
import { saveScreenshot } from "@/lib/storage";
import { notify } from "@/lib/notify";

const DISPUTE_WINDOW_HOURS = 48;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireUser();
  if (error) return error;
  const { id: matchId } = await params;

  const match = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!match) return NextResponse.json({ error: "Partido no encontrado." }, { status: 404 });
  if (match.status !== "PLAYED") {
    return NextResponse.json({ error: "Solo se puede impugnar un resultado ya cargado." }, { status: 409 });
  }
  const hoursSince = (Date.now() - match.updatedAt.getTime()) / 1000 / 3600;
  if (hoursSince > DISPUTE_WINDOW_HOURS) {
    return NextResponse.json(
      { error: `La ventana para impugnar (${DISPUTE_WINDOW_HOURS} h) ya cerró.` },
      { status: 409 }
    );
  }

  const form = await req.formData();
  const reason = String(form.get("reason") ?? "").trim();
  const screenshot = form.get("screenshot");
  if (!reason) return NextResponse.json({ error: "Debes indicar el motivo de la impugnación." }, { status: 400 });

  let screenshotUrl: string | undefined;
  if (screenshot instanceof File && screenshot.size > 0) {
    screenshotUrl = await saveScreenshot(screenshot);
  }

  await db.insert(disputes).values({
    matchId,
    raisedById: session!.user.id,
    reason,
    screenshotUrl,
  });

  await db.update(matches).set({ status: "DISPUTED", updatedAt: new Date() }).where(eq(matches.id, matchId));

  // Notifica a todos los admins.
  const admins = await db.query.users.findMany({ where: eq(users.role, "ADMIN") });
  for (const admin of admins) {
    await notify({
      userId: admin.id,
      type: "DISPUTE_RAISED",
      title: "Nueva disputa por resolver",
      body: `Se impugnó el resultado de un partido: "${reason}"`,
      matchId,
      tournamentId: match.tournamentId,
    });
  }

  return NextResponse.json({ ok: true });
}

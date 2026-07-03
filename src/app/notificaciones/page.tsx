import { auth } from "@/lib/auth";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import Link from "next/link";
import clsx from "clsx";

export const dynamic = "force-dynamic";

export default async function NotificacionesPage() {
  const session = await auth();
  if (!session?.user) return null;

  const list = await db.query.notifications.findMany({
    where: eq(notifications.userId, session.user.id),
    orderBy: [desc(notifications.createdAt)],
    limit: 50,
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold">Notificaciones</h1>
      {list.length === 0 ? (
        <p className="text-foreground-muted">No tienes notificaciones todavía.</p>
      ) : (
        <div className="card divide-y divide-border-subtle">
          {list.map((n) => (
            <Link
              key={n.id}
              href={n.matchId ? `/partidos/${n.matchId}` : "/"}
              className={clsx(
                "block px-5 py-4 transition hover:bg-background-elevated",
                !n.read && "bg-accent/5"
              )}
            >
              <p className="font-medium">{n.title}</p>
              <p className="text-sm text-foreground-muted">{n.body}</p>
              <p className="mt-1 text-xs text-foreground-muted">
                {new Date(n.createdAt).toLocaleString("es-CL")}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

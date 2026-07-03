import { auth } from "@/lib/auth";

export async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    return { error: new Response("No autenticado", { status: 401 }) as Response, session: null };
  }
  return { error: null, session };
}

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    return { error: new Response("No autenticado", { status: 401 }), session: null };
  }
  if (session.user.role !== "ADMIN") {
    return { error: new Response("Requiere rol de administrador", { status: 403 }), session: null };
  }
  return { error: null, session };
}

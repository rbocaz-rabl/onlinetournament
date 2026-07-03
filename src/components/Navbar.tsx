import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { Trophy, Shield, Bell, LogOut } from "lucide-react";

export default async function Navbar() {
  const session = await auth();

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
          <Trophy className="h-6 w-6 text-accent" />
          <span>
            Torneo<span className="gradient-text">Hub</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 text-sm">
          <Link
            href="/"
            className="rounded-lg px-3 py-2 text-foreground-muted transition hover:bg-background-elevated hover:text-foreground"
          >
            Torneos
          </Link>

          {session?.user && (
            <Link
              href="/mis-partidos"
              className="rounded-lg px-3 py-2 text-foreground-muted transition hover:bg-background-elevated hover:text-foreground"
            >
              Mis partidos
            </Link>
          )}

          {session?.user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-foreground-muted transition hover:bg-background-elevated hover:text-foreground"
            >
              <Shield className="h-4 w-4" /> Admin
            </Link>
          )}

          {session?.user && (
            <Link
              href="/notificaciones"
              className="rounded-lg p-2 text-foreground-muted transition hover:bg-background-elevated hover:text-foreground"
              title="Notificaciones"
            >
              <Bell className="h-4 w-4" />
            </Link>
          )}

          {session?.user ? (
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button
                type="submit"
                className="ml-1 flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-2 text-foreground-muted transition hover:border-danger/40 hover:text-danger"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{session.user.name ?? session.user.email}</span>
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="ml-1 rounded-lg bg-accent px-4 py-2 font-medium text-white transition hover:opacity-90"
            >
              Ingresar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

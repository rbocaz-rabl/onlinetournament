import Link from "next/link";
import { Users, Trophy, AlertTriangle, LayoutDashboard } from "lucide-react";

const links = [
  { href: "/admin", label: "Resumen", icon: LayoutDashboard },
  { href: "/admin/torneos", label: "Torneos", icon: Trophy },
  { href: "/admin/usuarios", label: "Usuarios", icon: Users },
  { href: "/admin/disputas", label: "Disputas", icon: AlertTriangle },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-6xl gap-8 px-4 py-10 sm:px-6">
      <aside className="w-48 shrink-0">
        <p className="mb-4 px-2 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          Administración
        </p>
        <nav className="flex flex-col gap-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground-muted transition hover:bg-background-elevated hover:text-foreground"
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

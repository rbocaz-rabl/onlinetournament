import { db } from "@/db";
import CreateUserForm from "@/components/admin/CreateUserForm";

export const dynamic = "force-dynamic";

export default async function UsuariosPage() {
  const all = await db.query.users.findMany({ orderBy: (u, { desc }) => [desc(u.createdAt)] });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Usuarios</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-foreground-muted">
                <th className="px-4 py-3">Correo</th>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Rol</th>
              </tr>
            </thead>
            <tbody>
              {all.map((u) => (
                <tr key={u.id} className="border-b border-border-subtle/50 last:border-0">
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3 text-foreground-muted">{u.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-background-elevated px-2.5 py-1 text-xs">
                      {u.role === "ADMIN" ? "Administrador" : "Jugador"}
                    </span>
                  </td>
                </tr>
              ))}
              {all.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-foreground-muted">
                    Todavía no hay usuarios cargados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <CreateUserForm />
      </div>
    </div>
  );
}

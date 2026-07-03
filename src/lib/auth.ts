import NextAuth from "next-auth";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/db";
import { users, accounts, sessions, verificationTokens } from "@/db/schema";
import { eq } from "drizzle-orm";
import { authConfig } from "./auth.config";

/**
 * Configuración completa de Auth.js (Node.js runtime): incluye el adapter
 * de Drizzle/Postgres y la regla de negocio "no hay autorregistro, solo
 * usuarios pre-cargados por un admin pueden iniciar sesión".
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user }) {
      if (!user.email) return false;
      const existing = await db.query.users.findFirst({
        where: eq(users.email, user.email.toLowerCase()),
      });
      if (!existing) {
        return "/login?error=NoInvitado";
      }
      return true;
    },
  },
});

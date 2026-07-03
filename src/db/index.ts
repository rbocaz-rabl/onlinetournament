import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema";

declare global {
  var __dbClient: ReturnType<typeof createClient> | undefined;
}

// MVP: SQLite local (archivo en disco). Para producción con más de un
// servidor/instancia, cambia DATABASE_URL a una base Turso (libsql remoto,
// gratis para empezar) sin tocar código: sigue siendo el mismo driver.
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL no está definida. Configúrala en .env (ver .env.example).");
}

const client =
  global.__dbClient ??
  createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

if (process.env.NODE_ENV !== "production") {
  global.__dbClient = client;
}

export const db = drizzle(client, { schema });

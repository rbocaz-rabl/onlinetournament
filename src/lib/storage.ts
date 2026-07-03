import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";

/**
 * Abstracción de almacenamiento de capturas de pantalla.
 *
 * Implementación actual: filesystem local en /public/uploads (sirve para
 * desarrollo y para desplegar en un servidor con disco persistente).
 *
 * Para producción "clase mundial" en Vercel se recomienda reemplazar el
 * cuerpo de `saveScreenshot` por una subida a un bucket S3-compatible
 * (Cloudflare R2 / Supabase Storage) y devolver la URL pública del objeto.
 * La firma de la función no cambiaría, por lo que el resto del código no
 * se ve afectado.
 */
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function saveScreenshot(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Formato de imagen no permitido. Usa PNG, JPG o WEBP.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("La imagen supera el tamaño máximo permitido (8 MB).");
  }

  await mkdir(UPLOAD_DIR, { recursive: true });

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, filename), buffer);

  return `/uploads/${filename}`;
}

import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

// Instancia "edge-safe" de Auth.js, sin adapter: solo decodifica el JWT de
// sesión. Se usa exclusivamente aquí, en el middleware.
const { auth } = NextAuth(authConfig);

const ADMIN_PREFIX = "/admin";
const PLAYER_PREFIXES = ["/mis-partidos", "/notificaciones"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth;
  const role = req.auth?.user?.role;

  if (pathname.startsWith(ADMIN_PREFIX)) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL(`/login?callbackUrl=${pathname}`, req.url));
    }
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  if (PLAYER_PREFIXES.some((p) => pathname.startsWith(p)) && !isLoggedIn) {
    return NextResponse.redirect(new URL(`/login?callbackUrl=${pathname}`, req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/mis-partidos/:path*", "/notificaciones/:path*"],
};

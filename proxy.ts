import { NextResponse, type NextRequest } from "next/server";

/**
 * Chequeo optimista del panel: sin cookie de sesión → login.
 * La verificación real (firma y vencimiento) ocurre en requireAdmin() dentro
 * de cada página y server action del panel.
 */
const SESSION_COOKIE = "ab_session";

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const isLogin = pathname === "/admin/login";
  if (!isLogin && !request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};

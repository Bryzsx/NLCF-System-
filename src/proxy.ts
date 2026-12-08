import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next 16: middleware.ts was renamed to proxy.ts.
// We only check for the session COOKIE here (no DB/edge issues);
// real role checks happen server-side in layouts via requireAdmin().

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export function proxy(request: NextRequest) {
  const { pathname } = new URL(request.url);
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));

  const isProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/print");

  if (isProtected && !hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Home is the login page — send signed-in users to their dashboard
  if (pathname === "/" && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/admin/:path*", "/print/:path*", "/login"],
};

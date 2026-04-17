import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { canAccess, getDefaultRedirect } from "@/lib/permissions";
import type { UserRole } from "@prisma/client";

const PUBLIC_ROUTES = ["/", "/login", "/register", "/forgot-password", "/403", "/404"];
const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

export default auth(async function middleware(req: NextRequest & { auth: { user?: { id: string; role?: string; status?: string } } | null }) {
  const { nextUrl } = req;
  const session = req.auth;
  const isLoggedIn = !!session?.user;
  const pathname = nextUrl.pathname;

  // Allow public assets and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.includes(".") ||
    pathname.startsWith("/api/public")
  ) {
    return NextResponse.next();
  }

  // Redirect logged-in users away from auth pages
  if (isLoggedIn && AUTH_ROUTES.includes(pathname)) {
    const role = session?.user?.role as UserRole;
    return NextResponse.redirect(new URL(getDefaultRedirect(role), req.url));
  }

  // Allow public routes
  if (PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }

  // Require auth for protected routes
  if (!isLoggedIn) {
    const callbackUrl = encodeURIComponent(pathname);
    return NextResponse.redirect(new URL(`/login?callbackUrl=${callbackUrl}`, req.url));
  }

  // Check account status
  if (session?.user?.status === "LOCKED") {
    return NextResponse.redirect(new URL("/403?reason=locked", req.url));
  }

  // Onboarding check for students
  if (pathname !== "/onboarding" && session?.user?.role === "STUDENT") {
    // Onboarding check is handled at the page level
  }

  // RBAC check
  const role = session?.user?.role as UserRole;
  if (role && !canAccess(role, pathname)) {
    return NextResponse.redirect(new URL("/403", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

import type { UserRole } from "@prisma/client";

export const ROLE_ROUTES: Record<UserRole, string[]> = {
  ADMIN: ["/admin"],
  ACCOUNTANT: ["/accountant"],
  STUDENT: ["/student"],
};

export const DEFAULT_REDIRECT: Record<UserRole, string> = {
  ADMIN: "/admin/dashboard",
  ACCOUNTANT: "/accountant/dashboard",
  STUDENT: "/student/dashboard",
};

export function canAccess(role: UserRole, pathname: string): boolean {
  if (pathname.startsWith("/admin") && role !== "ADMIN") return false;
  if (pathname.startsWith("/accountant") && role !== "ACCOUNTANT" && role !== "ADMIN") return false;
  if (pathname.startsWith("/student") && role !== "STUDENT") return false;
  return true;
}

export function getDefaultRedirect(role: UserRole): string {
  return DEFAULT_REDIRECT[role] ?? "/";
}

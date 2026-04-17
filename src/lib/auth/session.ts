import { auth } from "@/lib/auth";
import type { UserRole } from "@prisma/client";

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireRole(...roles: UserRole[]) {
  const user = await requireAuth();
  // ADMIN can access everything
  if (user.role === "ADMIN") return user;
  if (!roles.includes(user.role as UserRole)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function isAdmin() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN";
}

export async function isAccountant() {
  const user = await getCurrentUser();
  return user?.role === "ACCOUNTANT";
}

export async function isStudent() {
  const user = await getCurrentUser();
  return user?.role === "STUDENT";
}

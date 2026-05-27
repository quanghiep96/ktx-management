import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  await requireRole("ADMIN");

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const applications = await db.priorityApplication.findMany({
    where: status ? { status: status as "PENDING" | "APPROVED" | "REJECTED" } : undefined,
    include: {
      student: {
        select: {
          id: true,
          studentCode: true,
          user: { select: { name: true, email: true } },
        },
      },
      priorityGroup: { select: { id: true, name: true } },
      reviewedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(applications);
}

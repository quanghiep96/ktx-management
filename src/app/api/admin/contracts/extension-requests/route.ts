import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function GET() {
  await requireRole("ADMIN");

  const requests = await db.contractExtensionRequest.findMany({
    include: {
      contract: {
        include: {
          student: { include: { user: { select: { name: true, email: true } } } },
          room: { include: { building: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(requests);
}

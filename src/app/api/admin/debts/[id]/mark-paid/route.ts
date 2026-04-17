import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN", "ACCOUNTANT");
  const { id } = await params;

  await db.debt.update({
    where: { id },
    data: { status: "PAID" },
  });

  return NextResponse.json({ success: true });
}

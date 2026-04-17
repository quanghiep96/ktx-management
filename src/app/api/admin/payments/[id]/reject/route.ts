import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN", "ACCOUNTANT");
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const payment = await db.payment.findUnique({ where: { id } });
  if (!payment || payment.status !== "PENDING") {
    return NextResponse.json({ error: "Không thể từ chối thanh toán này" }, { status: 400 });
  }

  await db.payment.update({
    where: { id },
    data: { status: "REJECTED", note: body.note ?? null },
  });

  return NextResponse.json({ success: true });
}

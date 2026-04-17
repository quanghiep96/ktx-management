import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN", "ACCOUNTANT");
  const { id } = await params;

  const payment = await db.payment.findUnique({ where: { id } });
  if (!payment || payment.status !== "PENDING") {
    return NextResponse.json({ error: "Không thể xác nhận thanh toán này" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id },
      data: { status: "CONFIRMED", confirmedAt: new Date(), confirmedById: user.id },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "CONFIRM_PAYMENT",
        entityType: "Payment",
        entityId: id,
      },
    });
  });

  return NextResponse.json({ success: true });
}

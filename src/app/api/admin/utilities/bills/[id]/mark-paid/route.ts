import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;

  const bill = await db.utilityBill.findUnique({ where: { id } });
  if (!bill) return NextResponse.json({ error: "Không tìm thấy hóa đơn" }, { status: 404 });
  if (bill.status === "PAID") return NextResponse.json({ error: "Hóa đơn đã được thanh toán" }, { status: 400 });

  await db.utilityBill.update({ where: { id }, data: { status: "PAID" } });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "MARK_UTILITY_BILL_PAID",
      entityType: "UtilityBill",
      entityId: id,
    },
  });

  return NextResponse.json({ success: true });
}

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { createPaymentSchema } from "@/lib/validators/payment";

export async function POST(req: Request) {
  const user = await requireRole("STUDENT");

  const profile = await db.studentProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ sinh viên" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = createPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  // Verify contract belongs to student
  const contract = await db.rentalContract.findFirst({
    where: { id: parsed.data.contractId, studentId: profile.id, status: "ACTIVE" },
  });
  if (!contract) {
    return NextResponse.json({ error: "Hợp đồng không hợp lệ" }, { status: 400 });
  }

  const payment = await db.payment.create({
    data: {
      contractId: parsed.data.contractId,
      studentId: profile.id,
      amount: parsed.data.amount,
      method: parsed.data.method,
      note: parsed.data.note ?? null,
      proofImageUrl: parsed.data.proofImageUrl || null,
      status: "PENDING",
      paidAt: new Date(),
    },
  });

  return NextResponse.json(payment, { status: 201 });
}

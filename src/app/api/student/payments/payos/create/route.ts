import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import payos from "@/lib/payos";

export async function POST(req: Request) {
  const user = await requireRole("STUDENT");

  const profile = await db.studentProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ sinh viên" }, { status: 404 });
  }

  const body = await req.json();
  const { contractId, amount, note } = body as {
    contractId: string;
    amount: number;
    note?: string;
  };

  if (!contractId || !amount || amount <= 0) {
    return NextResponse.json({ error: "Thiếu thông tin thanh toán" }, { status: 400 });
  }

  const contract = await db.rentalContract.findFirst({
    where: { id: contractId, studentId: profile.id, status: "ACTIVE" },
    include: { room: { include: { building: true } } },
  });

  if (!contract) {
    return NextResponse.json({ error: "Hợp đồng không hợp lệ" }, { status: 400 });
  }

  // PayOS orderCode must be a positive integer ≤ 20 digits
  const orderCode = Date.now() % 999999999;

  // Create pending payment record first
  const payment = await db.payment.create({
    data: {
      contractId,
      studentId: profile.id,
      amount,
      method: "PAYOS",
      status: "PENDING",
      note: note ?? null,
      paidAt: new Date(),
    },
  });

  const returnUrl = `${process.env.PAYOS_RETURN_URL}?paymentId=${payment.id}`;
  const cancelUrl = `${process.env.PAYOS_CANCEL_URL ?? process.env.NEXT_PUBLIC_APP_URL + "/student/payments"}?status=cancelled`;

  // Description max 25 chars for PayOS
  const description = `Tien phong ${contract.room.code}`.slice(0, 25);

  try {
    const paymentLink = await payos.paymentRequests.create({
      orderCode,
      amount: Math.round(amount),
      description,
      returnUrl,
      cancelUrl,
    });

    return NextResponse.json({
      checkoutUrl: paymentLink.checkoutUrl,
      paymentId: payment.id,
      orderCode,
    });
  } catch (err: unknown) {
    // Clean up the pending payment if PayOS call fails
    await db.payment.delete({ where: { id: payment.id } });
    console.error("PayOS create error:", err);
    return NextResponse.json(
      { error: "Không thể tạo link thanh toán. Vui lòng thử lại." },
      { status: 502 }
    );
  }
}

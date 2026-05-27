import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

// POST: admin extends a contract's end date
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const { newEndDate, note } = body;

  if (!newEndDate) {
    return NextResponse.json({ error: "Vui lòng chọn ngày gia hạn mới" }, { status: 400 });
  }

  const contract = await db.rentalContract.findUnique({
    where: { id },
    include: { room: true, student: true },
  });

  if (!contract || contract.status !== "ACTIVE") {
    return NextResponse.json({ error: "Hợp đồng không hợp lệ hoặc không đang hiệu lực" }, { status: 400 });
  }

  const newEnd = new Date(newEndDate);
  if (newEnd <= contract.endDate) {
    return NextResponse.json({ error: "Ngày gia hạn mới phải sau ngày kết thúc hiện tại" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.rentalContract.update({
      where: { id },
      data: { endDate: newEnd },
    });

    // If there was a pending extension request, approve it
    await tx.contractExtensionRequest.updateMany({
      where: { contractId: id, status: "PENDING" },
      data: {
        status: "APPROVED",
        reviewNote: note ?? "Đã gia hạn bởi quản trị viên",
        reviewedAt: new Date(),
      },
    });

    const studentUser = await tx.studentProfile.findUnique({
      where: { id: contract.studentId },
      select: { userId: true },
    });
    if (studentUser) {
      await tx.notification.create({
        data: {
          recipientId: studentUser.userId,
          senderId: user.id,
          title: "Hợp đồng đã được gia hạn",
          content: `Hợp đồng thuê phòng ${contract.room.code} của bạn đã được gia hạn đến ${newEnd.toLocaleDateString("vi-VN")}.`,
          type: "CONTRACT_EXPIRATION",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "EXTEND_CONTRACT",
        entityType: "RentalContract",
        entityId: id,
        payload: { oldEndDate: contract.endDate, newEndDate: newEnd },
      },
    });
  });

  return NextResponse.json({ success: true });
}

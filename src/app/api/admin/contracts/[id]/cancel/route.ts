import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

// POST: admin cancels a contract (CANCELLED status — before it starts or by mutual agreement)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const { reason } = body;

  const contract = await db.rentalContract.findUnique({
    where: { id },
    include: { room: true },
  });

  if (!contract) {
    return NextResponse.json({ error: "Không tìm thấy hợp đồng" }, { status: 404 });
  }

  if (contract.status !== "ACTIVE") {
    return NextResponse.json({ error: "Chỉ có thể huỷ hợp đồng đang hiệu lực" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.rentalContract.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    // Update room occupancy
    const newOccupancy = Math.max(0, contract.room.occupancy - 1);
    await tx.room.update({
      where: { id: contract.roomId },
      data: {
        occupancy: newOccupancy,
        status: newOccupancy < contract.room.capacity ? "AVAILABLE" : "FULL",
      },
    });

    // End room assignment
    await tx.roomAssignment.updateMany({
      where: { studentId: contract.studentId, roomId: contract.roomId, isActive: true },
      data: { isActive: false, endedAt: new Date() },
    });

    // Reject pending extension requests
    await tx.contractExtensionRequest.updateMany({
      where: { contractId: id, status: "PENDING" },
      data: { status: "REJECTED", reviewNote: "Hợp đồng đã bị huỷ", reviewedAt: new Date() },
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
          title: "Hợp đồng thuê phòng đã bị huỷ",
          content: reason
            ? `Hợp đồng thuê phòng ${contract.room.code} của bạn đã bị huỷ. Lý do: ${reason}`
            : `Hợp đồng thuê phòng ${contract.room.code} của bạn đã bị huỷ.`,
          type: "GENERAL",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "CANCEL_CONTRACT",
        entityType: "RentalContract",
        entityId: id,
        payload: { reason },
      },
    });
  });

  return NextResponse.json({ success: true });
}

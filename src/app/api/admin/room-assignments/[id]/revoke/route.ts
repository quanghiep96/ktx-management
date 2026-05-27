import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

// POST: revoke student's rental rights (end assignment + cancel active contract)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const { reason } = body;

  const assignment = await db.roomAssignment.findUnique({
    where: { id },
    include: { room: true, student: true },
  });

  if (!assignment || !assignment.isActive) {
    return NextResponse.json({ error: "Không tìm thấy phân phòng hợp lệ" }, { status: 404 });
  }

  await db.$transaction(async (tx) => {
    // End assignment
    await tx.roomAssignment.update({
      where: { id },
      data: { isActive: false, endedAt: new Date() },
    });

    // Decrease room occupancy
    const newOccupancy = Math.max(0, assignment.room.occupancy - 1);
    await tx.room.update({
      where: { id: assignment.roomId },
      data: {
        occupancy: newOccupancy,
        status: newOccupancy < assignment.room.capacity ? "AVAILABLE" : "FULL",
      },
    });

    // Cancel active contracts
    await tx.rentalContract.updateMany({
      where: { studentId: assignment.studentId, roomId: assignment.roomId, status: "ACTIVE" },
      data: { status: "CANCELLED" },
    });

    // Notify student
    const studentUser = await tx.studentProfile.findUnique({
      where: { id: assignment.studentId },
      select: { userId: true },
    });
    if (studentUser) {
      await tx.notification.create({
        data: {
          recipientId: studentUser.userId,
          senderId: user.id,
          title: "Quyền thuê phòng đã bị huỷ",
          content: reason
            ? `Quyền thuê phòng ${assignment.room.code} của bạn đã bị huỷ. Lý do: ${reason}`
            : `Quyền thuê phòng ${assignment.room.code} của bạn đã bị huỷ bởi ban quản lý.`,
          type: "GENERAL",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "REVOKE_RENTAL_RIGHTS",
        entityType: "RoomAssignment",
        entityId: id,
        payload: { studentId: assignment.studentId, roomId: assignment.roomId, reason },
      },
    });
  });

  return NextResponse.json({ success: true });
}

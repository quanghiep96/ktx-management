import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;

  const registration = await db.roomRegistration.findUnique({
    where: { id },
    include: { room: true },
  });

  if (!registration) {
    return NextResponse.json({ error: "Không tìm thấy đơn đăng ký" }, { status: 404 });
  }

  if (registration.status !== "PENDING") {
    return NextResponse.json({ error: "Đơn đăng ký này không ở trạng thái chờ duyệt" }, { status: 400 });
  }

  // Check room capacity
  if (registration.room.occupancy >= registration.room.capacity) {
    return NextResponse.json({ error: "Phòng đã đầy, không thể duyệt" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    // Approve registration
    await tx.roomRegistration.update({
      where: { id },
      data: { status: "APPROVED", approvedAt: new Date() },
    });

    // Update room occupancy
    await tx.room.update({
      where: { id: registration.roomId },
      data: {
        occupancy: { increment: 1 },
        status: registration.room.occupancy + 1 >= registration.room.capacity ? "FULL" : "AVAILABLE",
      },
    });

    // Create room assignment
    await tx.roomAssignment.create({
      data: {
        studentId: registration.studentId,
        roomId: registration.roomId,
        isActive: true,
      },
    });

    // Send notification
    const studentUser = await tx.studentProfile.findUnique({
      where: { id: registration.studentId },
      select: { userId: true },
    });
    if (studentUser) {
      await tx.notification.create({
        data: {
          recipientId: studentUser.userId,
          senderId: user.id,
          title: "Đơn đăng ký phòng được duyệt",
          content: "Đơn đăng ký phòng của bạn đã được duyệt. Vui lòng liên hệ ban quản lý để hoàn thiện thủ tục.",
          type: "REGISTRATION_RESULT",
        },
      });
    }

    // Audit log
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "APPROVE_REGISTRATION",
        entityType: "RoomRegistration",
        entityId: id,
        payload: { registrationId: id, roomId: registration.roomId },
      },
    });
  });

  return NextResponse.json({ success: true });
}

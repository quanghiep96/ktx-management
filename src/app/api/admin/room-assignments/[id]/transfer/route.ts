import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

// POST: transfer student from current room to a new room
// Cancels old contract, creates new contract for new room
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const { newRoomId, note, newEndDate } = body;

  if (!newRoomId) {
    return NextResponse.json({ error: "Vui lòng chọn phòng mới" }, { status: 400 });
  }

  const assignment = await db.roomAssignment.findUnique({
    where: { id },
    include: { room: true, student: true },
  });

  if (!assignment || !assignment.isActive) {
    return NextResponse.json({ error: "Không tìm thấy phân phòng hợp lệ" }, { status: 404 });
  }

  if (assignment.roomId === newRoomId) {
    return NextResponse.json({ error: "Phòng mới phải khác phòng hiện tại" }, { status: 400 });
  }

  const newRoom = await db.room.findUnique({ where: { id: newRoomId } });
  if (!newRoom) return NextResponse.json({ error: "Không tìm thấy phòng mới" }, { status: 404 });
  if (newRoom.occupancy >= newRoom.capacity) {
    return NextResponse.json({ error: "Phòng mới đã đầy" }, { status: 400 });
  }

  // Find old active contract to carry over its end date
  const oldContract = await db.rentalContract.findFirst({
    where: { studentId: assignment.studentId, roomId: assignment.roomId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  const contractEndDate = newEndDate
    ? new Date(newEndDate)
    : oldContract?.endDate ?? new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000);

  await db.$transaction(async (tx) => {
    // End current assignment
    await tx.roomAssignment.update({
      where: { id },
      data: { isActive: false, endedAt: new Date() },
    });

    // Decrease old room occupancy
    const oldOccupancy = Math.max(0, assignment.room.occupancy - 1);
    await tx.room.update({
      where: { id: assignment.roomId },
      data: {
        occupancy: oldOccupancy,
        status: oldOccupancy < assignment.room.capacity ? "AVAILABLE" : "FULL",
      },
    });

    // Create new assignment
    await tx.roomAssignment.create({
      data: {
        studentId: assignment.studentId,
        roomId: newRoomId,
        isActive: true,
        note: note ?? `Chuyển từ phòng ${assignment.room.code}`,
      },
    });

    // Increase new room occupancy
    const updatedOccupancy = newRoom.occupancy + 1;
    await tx.room.update({
      where: { id: newRoomId },
      data: {
        occupancy: updatedOccupancy,
        status: updatedOccupancy >= newRoom.capacity ? "FULL" : "AVAILABLE",
      },
    });

    // Cancel old active contract
    if (oldContract) {
      await tx.rentalContract.update({
        where: { id: oldContract.id },
        data: { status: "CANCELLED" },
      });
      // Reject any pending extension requests on old contract
      await tx.contractExtensionRequest.updateMany({
        where: { contractId: oldContract.id, status: "PENDING" },
        data: { status: "REJECTED", reviewNote: "Hợp đồng đã bị huỷ do chuyển phòng", reviewedAt: new Date() },
      });
    }

    // Create new contract for new room
    await tx.rentalContract.create({
      data: {
        studentId: assignment.studentId,
        roomId: newRoomId,
        startDate: new Date(),
        endDate: contractEndDate,
        monthlyRent: newRoom.monthlyPrice,
        status: "ACTIVE",
        note: `Chuyển từ phòng ${assignment.room.code}${note ? ` — ${note}` : ""}`,
      },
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
          title: "Bạn đã được chuyển phòng",
          content: `Bạn đã được chuyển từ phòng ${assignment.room.code} sang phòng ${newRoom.code}. Hợp đồng cũ đã bị huỷ và hợp đồng mới đã được tạo tự động.`,
          type: "GENERAL",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "TRANSFER_ROOM",
        entityType: "RoomAssignment",
        entityId: id,
        payload: {
          studentId: assignment.studentId,
          fromRoomId: assignment.roomId,
          toRoomId: newRoomId,
          oldContractCancelled: !!oldContract,
          newContractCreated: true,
        },
      },
    });
  });

  return NextResponse.json({ success: true });
}

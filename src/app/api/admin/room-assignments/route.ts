import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

// GET: list all active room assignments
export async function GET() {
  await requireRole("ADMIN");

  const assignments = await db.roomAssignment.findMany({
    include: {
      student: {
        include: {
          user: { select: { name: true, email: true, image: true } },
        },
      },
      room: { include: { building: true } },
    },
    orderBy: { assignedAt: "desc" },
  });

  return NextResponse.json(assignments);
}

// POST: manually assign a student to a room (auto-creates contract if student has none)
export async function POST(req: Request) {
  const user = await requireRole("ADMIN");
  const body = await req.json();
  const { studentId, roomId, note, startDate, endDate } = body;

  if (!studentId || !roomId) {
    return NextResponse.json({ error: "Thiếu thông tin sinh viên hoặc phòng" }, { status: 400 });
  }
  if (!startDate || !endDate) {
    return NextResponse.json({ error: "Vui lòng chọn thời hạn hợp đồng" }, { status: 400 });
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (end <= start) {
    return NextResponse.json({ error: "Ngày kết thúc phải sau ngày bắt đầu" }, { status: 400 });
  }

  const [student, room] = await Promise.all([
    db.studentProfile.findUnique({ where: { id: studentId } }),
    db.room.findUnique({ where: { id: roomId } }),
  ]);

  if (!student) return NextResponse.json({ error: "Không tìm thấy sinh viên" }, { status: 404 });
  if (!room) return NextResponse.json({ error: "Không tìm thấy phòng" }, { status: 404 });

  if (room.occupancy >= room.capacity) {
    return NextResponse.json({ error: "Phòng đã đầy" }, { status: 400 });
  }

  // Check if student already has an active assignment
  const existing = await db.roomAssignment.findFirst({
    where: { studentId, isActive: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Sinh viên đã có phòng đang ở. Vui lòng chuyển phòng thay vì phân phòng mới." },
      { status: 400 }
    );
  }

  // Check if student already has an active contract
  const activeContract = await db.rentalContract.findFirst({
    where: { studentId, status: "ACTIVE" },
  });

  await db.$transaction(async (tx) => {
    await tx.roomAssignment.create({
      data: { studentId, roomId, isActive: true, note: note ?? null },
    });

    const newOccupancy = room.occupancy + 1;
    await tx.room.update({
      where: { id: roomId },
      data: {
        occupancy: newOccupancy,
        status: newOccupancy >= room.capacity ? "FULL" : "AVAILABLE",
      },
    });

    // Auto-create contract if student doesn't have one
    if (!activeContract) {
      await tx.rentalContract.create({
        data: {
          studentId,
          roomId,
          startDate: start,
          endDate: end,
          monthlyRent: room.monthlyPrice,
          status: "ACTIVE",
          note: note ?? null,
        },
      });
    }

    const studentUser = await tx.studentProfile.findUnique({
      where: { id: studentId },
      select: { userId: true },
    });
    if (studentUser) {
      await tx.notification.create({
        data: {
          recipientId: studentUser.userId,
          senderId: user.id,
          title: "Bạn đã được phân phòng",
          content: `Bạn đã được phân vào phòng ${room.code}${!activeContract ? " và hợp đồng thuê đã được tạo tự động" : ""}. Vui lòng liên hệ ban quản lý để biết thêm chi tiết.`,
          type: "GENERAL",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "MANUAL_ROOM_ASSIGNMENT",
        entityType: "RoomAssignment",
        payload: { studentId, roomId, contractCreated: !activeContract },
      },
    });
  });

  return NextResponse.json({ success: true }, { status: 201 });
}

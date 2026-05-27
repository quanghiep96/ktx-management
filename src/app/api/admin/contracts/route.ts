import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { createContractSchema } from "@/lib/validators/contract";

export async function POST(req: Request) {
  const user = await requireRole("ADMIN");
  const body = await req.json();
  const parsed = createContractSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ", details: parsed.error.flatten() }, { status: 400 });
  }

  const { studentId, roomId, startDate, endDate, monthlyRent, note } = parsed.data;

  const [student, room] = await Promise.all([
    db.studentProfile.findUnique({ where: { id: studentId } }),
    db.room.findUnique({ where: { id: roomId } }),
  ]);

  if (!student) return NextResponse.json({ error: "Không tìm thấy sinh viên" }, { status: 404 });
  if (!room) return NextResponse.json({ error: "Không tìm thấy phòng" }, { status: 404 });

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (end <= start) {
    return NextResponse.json({ error: "Ngày kết thúc phải sau ngày bắt đầu" }, { status: 400 });
  }

  // Check if student already has an active contract
  const activeContract = await db.rentalContract.findFirst({
    where: { studentId, status: "ACTIVE" },
  });
  if (activeContract) {
    return NextResponse.json({ error: "Sinh viên đã có hợp đồng đang hiệu lực" }, { status: 400 });
  }

  const contract = await db.$transaction(async (tx) => {
    const newContract = await tx.rentalContract.create({
      data: {
        studentId,
        roomId,
        startDate: start,
        endDate: end,
        monthlyRent,
        status: "ACTIVE",
        note: note ?? null,
      },
    });

    // Ensure room assignment exists
    const existingAssignment = await tx.roomAssignment.findFirst({
      where: { studentId, roomId, isActive: true },
    });
    if (!existingAssignment) {
      await tx.roomAssignment.create({
        data: { studentId, roomId, isActive: true },
      });
      const newOccupancy = room.occupancy + 1;
      await tx.room.update({
        where: { id: roomId },
        data: {
          occupancy: newOccupancy,
          status: newOccupancy >= room.capacity ? "FULL" : "AVAILABLE",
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
          title: "Hợp đồng thuê phòng đã được tạo",
          content: `Hợp đồng thuê phòng ${room.code} của bạn đã được tạo từ ${start.toLocaleDateString("vi-VN")} đến ${end.toLocaleDateString("vi-VN")}.`,
          type: "GENERAL",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "CREATE_CONTRACT",
        entityType: "RentalContract",
        entityId: newContract.id,
        payload: { studentId, roomId },
      },
    });

    return newContract;
  });

  return NextResponse.json(contract, { status: 201 });
}

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

const rejectSchema = z.object({
  rejectionReason: z.string().min(5, "Lý do từ chối phải có ít nhất 5 ký tự"),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();

  const parsed = rejectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Vui lòng nhập lý do từ chối" }, { status: 400 });
  }

  const registration = await db.roomRegistration.findUnique({ where: { id } });
  if (!registration || registration.status !== "PENDING") {
    return NextResponse.json({ error: "Không thể từ chối đơn này" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.roomRegistration.update({
      where: { id },
      data: { status: "REJECTED", rejectionReason: parsed.data.rejectionReason },
    });

    const studentUser = await tx.studentProfile.findUnique({
      where: { id: registration.studentId },
      select: { userId: true },
    });
    if (studentUser) {
      await tx.notification.create({
        data: {
          recipientId: studentUser.userId,
          senderId: user.id,
          title: "Đơn đăng ký phòng bị từ chối",
          content: `Đơn đăng ký phòng của bạn đã bị từ chối. Lý do: ${parsed.data.rejectionReason}`,
          type: "REGISTRATION_RESULT",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "REJECT_REGISTRATION",
        entityType: "RoomRegistration",
        entityId: id,
        payload: { rejectionReason: parsed.data.rejectionReason },
      },
    });
  });

  return NextResponse.json({ success: true });
}

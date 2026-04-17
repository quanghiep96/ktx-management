import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

const createViolationSchema = z.object({
  studentEmail: z.string().email(),
  category: z.string().min(1),
  level: z.enum(["WARNING", "MINOR", "MAJOR", "SEVERE"]),
  description: z.string().min(5),
  occurredAt: z.string(),
});

export async function POST(req: Request) {
  const user = await requireRole("ADMIN");
  const body = await req.json();
  const parsed = createViolationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const studentUser = await db.user.findUnique({
    where: { email: parsed.data.studentEmail },
    include: { studentProfile: true },
  });

  if (!studentUser?.studentProfile) {
    return NextResponse.json({ error: "Không tìm thấy sinh viên" }, { status: 404 });
  }

  const violation = await db.violation.create({
    data: {
      studentId: studentUser.studentProfile.id,
      category: parsed.data.category,
      level: parsed.data.level,
      description: parsed.data.description,
      occurredAt: new Date(parsed.data.occurredAt),
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "CREATE_VIOLATION",
      entityType: "Violation",
      entityId: violation.id,
    },
  });

  // Notification to student
  await db.notification.create({
    data: {
      recipientId: studentUser.id,
      senderId: user.id,
      title: "Thông báo vi phạm nội quy",
      content: `Bạn bị ghi nhận vi phạm: ${parsed.data.category}. Mức độ: ${parsed.data.level}. ${parsed.data.description}`,
      type: "VIOLATION_ALERT",
    },
  });

  return NextResponse.json(violation, { status: 201 });
}

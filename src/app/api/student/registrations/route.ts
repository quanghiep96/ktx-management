import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { roomRegistrationSchema } from "@/lib/validators/registration";

export async function POST(req: Request) {
  const user = await requireRole("STUDENT");

  const profile = await db.studentProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return NextResponse.json({ error: "Vui lòng hoàn thiện hồ sơ trước" }, { status: 400 });
  }

  // Check if banned
  const banned = await db.disciplinaryAction.findFirst({
    where: {
      blockReRegistration: true,
      violation: { studentId: profile.id },
      OR: [{ actionEnd: null }, { actionEnd: { gte: new Date() } }],
    },
  });
  if (banned) {
    return NextResponse.json({ error: "Bạn đang bị cấm đăng ký phòng" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = roomRegistrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  // Check active registration in same semester
  const existing = await db.roomRegistration.findFirst({
    where: {
      studentId: profile.id,
      semesterId: parsed.data.semesterId,
      status: { in: ["PENDING", "APPROVED"] },
    },
  });
  if (existing) {
    return NextResponse.json({
      error: "Bạn đã có đơn đăng ký cho học kỳ này",
    }, { status: 400 });
  }

  // Check open period
  if (parsed.data.registrationPeriodId) {
    const period = await db.registrationPeriod.findUnique({
      where: { id: parsed.data.registrationPeriodId },
    });
    if (!period || period.status !== "OPEN") {
      return NextResponse.json({ error: "Đợt đăng ký không còn mở" }, { status: 400 });
    }
  }

  // Check room availability
  const room = await db.room.findUnique({ where: { id: parsed.data.roomId } });
  if (!room || room.status !== "AVAILABLE") {
    return NextResponse.json({ error: "Phòng không còn chỗ trống" }, { status: 400 });
  }

  const registration = await db.roomRegistration.create({
    data: {
      studentId: profile.id,
      roomId: parsed.data.roomId,
      semesterId: parsed.data.semesterId,
      registrationPeriodId: parsed.data.registrationPeriodId ?? null,
      status: "PENDING",
    },
  });

  return NextResponse.json(registration, { status: 201 });
}

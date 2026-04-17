import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingSchema } from "@/lib/validators/auth";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = onboardingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu không hợp lệ", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Check if studentCode already taken
  const existing = await db.studentProfile.findUnique({
    where: { studentCode: data.studentCode },
  });
  if (existing && existing.userId !== session.user.id) {
    return NextResponse.json(
      { error: "Mã sinh viên đã được sử dụng" },
      { status: 400 }
    );
  }

  const profile = await db.studentProfile.upsert({
    where: { userId: session.user.id },
    create: {
      userId: session.user.id,
      studentCode: data.studentCode,
      gender: data.gender,
      dateOfBirth: new Date(data.dateOfBirth),
      phone: data.phone ?? null,
      faculty: data.faculty,
      className: data.className,
      address: data.address ?? null,
      emergencyContact: data.emergencyContact ?? null,
      onboardingDone: true,
    },
    update: {
      studentCode: data.studentCode,
      gender: data.gender,
      dateOfBirth: new Date(data.dateOfBirth),
      phone: data.phone ?? null,
      faculty: data.faculty,
      className: data.className,
      address: data.address ?? null,
      emergencyContact: data.emergencyContact ?? null,
      onboardingDone: true,
    },
  });

  return NextResponse.json({ success: true, profile });
}

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function PUT(req: Request) {
  const user = await requireRole("STUDENT");
  const body = await req.json();

  const { name, phone, address, emergencyContact, dateOfBirth } = body;

  const profile = await db.studentProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ sinh viên" }, { status: 404 });
  }

  await db.$transaction(async (tx) => {
    if (name !== undefined) {
      await tx.user.update({ where: { id: user.id }, data: { name } });
    }

    await tx.studentProfile.update({
      where: { userId: user.id },
      data: {
        phone: phone ?? null,
        address: address ?? null,
        emergencyContact: emergencyContact ?? null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : profile.dateOfBirth,
      },
    });
  });

  return NextResponse.json({ success: true });
}

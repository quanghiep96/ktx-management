import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();

  const {
    name,
    phone,
    faculty,
    className,
    address,
    emergencyContact,
    priorityGroupId,
    dateOfBirth,
    gender,
  } = body;

  const profile = await db.studentProfile.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!profile) {
    return NextResponse.json({ error: "Không tìm thấy sinh viên" }, { status: 404 });
  }

  await db.$transaction(async (tx) => {
    // Update user name
    if (name !== undefined) {
      await tx.user.update({
        where: { id: profile.userId },
        data: { name },
      });
    }

    // Update student profile
    await tx.studentProfile.update({
      where: { id },
      data: {
        phone: phone ?? null,
        faculty: faculty ?? profile.faculty,
        className: className ?? profile.className,
        address: address ?? null,
        emergencyContact: emergencyContact ?? null,
        priorityGroupId: priorityGroupId || null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : profile.dateOfBirth,
        gender: gender ?? profile.gender,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "EDIT_STUDENT_PROFILE",
        entityType: "StudentProfile",
        entityId: id,
        payload: { fields: Object.keys(body) },
      },
    });
  });

  return NextResponse.json({ success: true });
}

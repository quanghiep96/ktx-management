import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const { reviewNote } = body as { reviewNote?: string };

  const application = await db.priorityApplication.findUnique({
    where: { id },
    include: { student: true, priorityGroup: true },
  });

  if (!application) {
    return NextResponse.json({ error: "Không tìm thấy đơn đăng ký" }, { status: 404 });
  }

  if (application.status !== "PENDING") {
    return NextResponse.json({ error: "Đơn này đã được xử lý trước đó" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.priorityApplication.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewNote: reviewNote ?? null,
        reviewedAt: new Date(),
        reviewedById: user.id,
      },
    });

    // Update the student's priorityGroupId on their profile
    await tx.studentProfile.update({
      where: { id: application.studentId },
      data: { priorityGroupId: application.priorityGroupId },
    });
  });

  return NextResponse.json({ success: true });
}

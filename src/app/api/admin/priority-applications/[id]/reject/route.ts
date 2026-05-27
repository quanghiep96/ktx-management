import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;

  const body = await req.json();
  const { reviewNote } = body as { reviewNote: string };

  if (!reviewNote?.trim()) {
    return NextResponse.json({ error: "Vui lòng nhập lý do từ chối" }, { status: 400 });
  }

  const application = await db.priorityApplication.findUnique({ where: { id } });

  if (!application) {
    return NextResponse.json({ error: "Không tìm thấy đơn đăng ký" }, { status: 404 });
  }

  if (application.status !== "PENDING") {
    return NextResponse.json({ error: "Đơn này đã được xử lý trước đó" }, { status: 400 });
  }

  await db.priorityApplication.update({
    where: { id },
    data: {
      status: "REJECTED",
      reviewNote,
      reviewedAt: new Date(),
      reviewedById: user.id,
    },
  });

  return NextResponse.json({ success: true });
}

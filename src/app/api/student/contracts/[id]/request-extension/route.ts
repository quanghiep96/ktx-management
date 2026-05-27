import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { extensionRequestSchema } from "@/lib/validators/contract";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("STUDENT");
  const { id } = await params;

  const profile = await db.studentProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ sinh viên" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = extensionRequestSchema.safeParse({ ...body, contractId: id });
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ", details: parsed.error.flatten() }, { status: 400 });
  }

  const contract = await db.rentalContract.findFirst({
    where: { id, studentId: profile.id, status: "ACTIVE" },
    include: { room: true },
  });

  if (!contract) {
    return NextResponse.json({ error: "Hợp đồng không hợp lệ" }, { status: 404 });
  }

  const requestedEnd = new Date(parsed.data.requestedEndDate);
  if (requestedEnd <= contract.endDate) {
    return NextResponse.json({ error: "Ngày gia hạn phải sau ngày kết thúc hiện tại" }, { status: 400 });
  }

  // Check if there's already a pending request
  const existing = await db.contractExtensionRequest.findFirst({
    where: { contractId: id, status: "PENDING" },
  });
  if (existing) {
    return NextResponse.json({ error: "Đã có yêu cầu gia hạn đang chờ xử lý" }, { status: 400 });
  }

  const request = await db.contractExtensionRequest.create({
    data: {
      contractId: id,
      requestedEndDate: requestedEnd,
      reason: parsed.data.reason ?? null,
      status: "PENDING",
    },
  });

  return NextResponse.json(request, { status: 201 });
}

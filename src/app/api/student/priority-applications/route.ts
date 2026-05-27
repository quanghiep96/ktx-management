import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { PRIORITY_REQUIRED_DOCS } from "@/lib/priority-docs";

export async function GET() {
  const user = await requireRole("STUDENT");

  const student = await db.studentProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!student) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ sinh viên" }, { status: 404 });
  }

  const applications = await db.priorityApplication.findMany({
    where: { studentId: student.id },
    include: {
      priorityGroup: { select: { id: true, name: true } },
      reviewedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(applications);
}

export async function POST(req: NextRequest) {
  const user = await requireRole("STUDENT");

  const student = await db.studentProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!student) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ sinh viên" }, { status: 404 });
  }

  const body = await req.json();
  const { priorityGroupId, documents, note } = body;

  if (!priorityGroupId) {
    return NextResponse.json({ error: "Vui lòng chọn diện ưu tiên" }, { status: 400 });
  }

  const group = await db.priorityGroup.findUnique({ where: { id: priorityGroupId } });
  if (!group) {
    return NextResponse.json({ error: "Diện ưu tiên không tồn tại" }, { status: 404 });
  }

  // Check if required docs are uploaded
  const requiredDocs = PRIORITY_REQUIRED_DOCS[priorityGroupId] ?? [];
  const uploadedKeys = (documents as Array<{ key: string }> ?? []).map((d) => d.key);
  const missingDocs = requiredDocs.filter((rd) => !uploadedKeys.includes(rd.key));

  if (missingDocs.length > 0) {
    return NextResponse.json(
      { error: `Thiếu giấy tờ bắt buộc: ${missingDocs.map((d) => d.name).join(", ")}` },
      { status: 400 }
    );
  }

  // Allow only one PENDING application per student at a time
  const existing = await db.priorityApplication.findFirst({
    where: { studentId: student.id, status: "PENDING" },
  });

  if (existing) {
    return NextResponse.json(
      { error: "Bạn đã có một đơn đang chờ xét duyệt" },
      { status: 400 }
    );
  }

  const application = await db.priorityApplication.create({
    data: {
      studentId: student.id,
      priorityGroupId,
      documents: documents ?? [],
      note: note ?? null,
      status: "PENDING",
    },
  });

  return NextResponse.json(application, { status: 201 });
}

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const { reviewNote } = body;

  if (!reviewNote?.trim()) {
    return NextResponse.json({ error: "Vui lòng nhập lý do từ chối" }, { status: 400 });
  }

  const extensionReq = await db.contractExtensionRequest.findUnique({
    where: { id },
    include: {
      contract: { include: { room: true } },
    },
  });

  if (!extensionReq || extensionReq.status !== "PENDING") {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.contractExtensionRequest.update({
      where: { id },
      data: { status: "REJECTED", reviewNote, reviewedAt: new Date() },
    });

    const studentUser = await tx.studentProfile.findUnique({
      where: { id: extensionReq.contract.studentId },
      select: { userId: true },
    });
    if (studentUser) {
      await tx.notification.create({
        data: {
          recipientId: studentUser.userId,
          senderId: user.id,
          title: "Yêu cầu gia hạn hợp đồng bị từ chối",
          content: `Yêu cầu gia hạn hợp đồng thuê phòng ${extensionReq.contract.room.code} đã bị từ chối. Lý do: ${reviewNote}`,
          type: "CONTRACT_EXPIRATION",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "REJECT_EXTENSION_REQUEST",
        entityType: "ContractExtensionRequest",
        entityId: id,
      },
    });
  });

  return NextResponse.json({ success: true });
}

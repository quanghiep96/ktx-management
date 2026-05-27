import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const { reviewNote } = body;

  const extensionReq = await db.contractExtensionRequest.findUnique({
    where: { id },
    include: {
      contract: { include: { room: true } },
    },
  });

  if (!extensionReq || extensionReq.status !== "PENDING") {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  if (extensionReq.contract.status !== "ACTIVE") {
    return NextResponse.json({ error: "Hợp đồng không còn hiệu lực" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.contractExtensionRequest.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewNote: reviewNote ?? null,
        reviewedAt: new Date(),
      },
    });

    await tx.rentalContract.update({
      where: { id: extensionReq.contractId },
      data: { endDate: extensionReq.requestedEndDate },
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
          title: "Yêu cầu gia hạn hợp đồng đã được duyệt",
          content: `Yêu cầu gia hạn hợp đồng thuê phòng ${extensionReq.contract.room.code} đến ${extensionReq.requestedEndDate.toLocaleDateString("vi-VN")} đã được chấp thuận.`,
          type: "CONTRACT_EXPIRATION",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "APPROVE_EXTENSION_REQUEST",
        entityType: "ContractExtensionRequest",
        entityId: id,
        payload: { contractId: extensionReq.contractId, newEndDate: extensionReq.requestedEndDate },
      },
    });
  });

  return NextResponse.json({ success: true });
}

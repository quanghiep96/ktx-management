import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;

  const contract = await db.rentalContract.findUnique({
    where: { id },
    include: { room: true },
  });

  if (!contract || contract.status !== "ACTIVE") {
    return NextResponse.json({ error: "Hợp đồng không hợp lệ" }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    await tx.rentalContract.update({
      where: { id },
      data: { status: "TERMINATED" },
    });

    // Update room occupancy
    const newOccupancy = Math.max(0, contract.room.occupancy - 1);
    await tx.room.update({
      where: { id: contract.roomId },
      data: {
        occupancy: newOccupancy,
        status: newOccupancy < contract.room.capacity ? "AVAILABLE" : "FULL",
      },
    });

    // End room assignment
    await tx.roomAssignment.updateMany({
      where: { studentId: contract.studentId, roomId: contract.roomId, isActive: true },
      data: { isActive: false, endedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "TERMINATE_CONTRACT",
        entityType: "RentalContract",
        entityId: id,
      },
    });
  });

  return NextResponse.json({ success: true });
}

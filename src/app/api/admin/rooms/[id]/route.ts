import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { roomSchema } from "@/lib/validators/room";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const parsed = roomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  // Fetch current occupancy to validate capacity
  const current = await db.room.findUnique({ where: { id }, select: { occupancy: true } });
  if (!current) {
    return NextResponse.json({ error: "Phòng không tồn tại" }, { status: 404 });
  }

  const { capacity, ...rest } = parsed.data;

  if (capacity < current.occupancy) {
    return NextResponse.json(
      {
        error: `Sức chứa không được nhỏ hơn số người đang ở hiện tại (${current.occupancy} người)`,
      },
      { status: 400 }
    );
  }

  // Auto-set status: if capacity equals occupancy → FULL; if > occupancy and currently FULL → AVAILABLE
  let status = rest.status;
  if (capacity === current.occupancy) {
    status = "FULL";
  } else if (capacity > current.occupancy && rest.status === "FULL") {
    status = "AVAILABLE";
  }

  const room = await db.room.update({
    where: { id },
    data: { ...rest, capacity, status, monthlyPrice: parsed.data.monthlyPrice },
  });
  return NextResponse.json(room);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;

  const contracts = await db.rentalContract.count({
    where: { roomId: id, status: "ACTIVE" },
  });
  if (contracts > 0) {
    return NextResponse.json({ error: "Phòng đang có sinh viên ở" }, { status: 400 });
  }

  await db.room.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

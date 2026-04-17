import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { buildingSchema } from "@/lib/validators/room";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const parsed = buildingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const building = await db.building.update({ where: { id }, data: parsed.data });
  return NextResponse.json(building);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;

  const roomCount = await db.room.count({ where: { buildingId: id } });
  if (roomCount > 0) {
    return NextResponse.json(
      { error: "Không thể xóa tòa nhà còn phòng" },
      { status: 400 }
    );
  }

  await db.building.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

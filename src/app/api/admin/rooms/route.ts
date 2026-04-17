import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { roomSchema } from "@/lib/validators/room";

export async function GET() {
  await requireRole("ADMIN");
  const rooms = await db.room.findMany({
    include: { building: true },
    orderBy: [{ buildingId: "asc" }, { code: "asc" }],
  });
  return NextResponse.json(rooms);
}

export async function POST(req: Request) {
  await requireRole("ADMIN");
  const body = await req.json();
  const parsed = roomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ", details: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await db.room.findUnique({ where: { code: parsed.data.code } });
  if (existing) {
    return NextResponse.json({ error: "Mã phòng đã tồn tại" }, { status: 400 });
  }

  const room = await db.room.create({
    data: {
      ...parsed.data,
      monthlyPrice: parsed.data.monthlyPrice,
    },
  });
  return NextResponse.json(room, { status: 201 });
}

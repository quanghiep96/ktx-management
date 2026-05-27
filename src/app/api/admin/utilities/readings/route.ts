import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

// GET: list all readings
export async function GET() {
  await requireRole("ADMIN");

  const readings = await db.utilityReading.findMany({
    include: {
      room: { include: { building: true } },
      recordedBy: { select: { name: true } },
    },
    orderBy: [{ year: "desc" }, { month: "desc" }, { recordedAt: "desc" }],
  });

  return NextResponse.json(readings);
}

// POST: record new utility reading
export async function POST(req: Request) {
  const user = await requireRole("ADMIN");
  const body = await req.json();
  const { roomId, month, year, electricityIndex, waterIndex } = body;

  if (!roomId || !month || !year || electricityIndex == null || waterIndex == null) {
    return NextResponse.json({ error: "Vui lòng điền đầy đủ thông tin" }, { status: 400 });
  }

  const room = await db.room.findUnique({ where: { id: roomId } });
  if (!room) return NextResponse.json({ error: "Không tìm thấy phòng" }, { status: 404 });

  // Upsert reading for this room/month/year
  const reading = await db.utilityReading.upsert({
    where: { roomId_month_year: { roomId, month: Number(month), year: Number(year) } },
    create: {
      roomId,
      month: Number(month),
      year: Number(year),
      electricityIndex: Number(electricityIndex),
      waterIndex: Number(waterIndex),
      recordedById: user.id,
      recordedAt: new Date(),
    },
    update: {
      electricityIndex: Number(electricityIndex),
      waterIndex: Number(waterIndex),
      recordedById: user.id,
      recordedAt: new Date(),
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "RECORD_UTILITY_READING",
      entityType: "UtilityReading",
      entityId: reading.id,
      payload: { roomId, month, year, electricityIndex, waterIndex },
    },
  });

  return NextResponse.json(reading, { status: 201 });
}

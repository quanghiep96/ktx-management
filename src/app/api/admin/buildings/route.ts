import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { buildingSchema } from "@/lib/validators/room";

export async function GET() {
  await requireRole("ADMIN");
  const buildings = await db.building.findMany({ orderBy: { code: "asc" } });
  return NextResponse.json(buildings);
}

export async function POST(req: Request) {
  await requireRole("ADMIN");
  const body = await req.json();
  const parsed = buildingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const existing = await db.building.findUnique({ where: { code: parsed.data.code } });
  if (existing) {
    return NextResponse.json({ error: "Mã tòa nhà đã tồn tại" }, { status: 400 });
  }

  const building = await db.building.create({ data: parsed.data });
  return NextResponse.json(building, { status: 201 });
}

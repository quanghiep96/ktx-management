import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function GET() {
  await requireRole("ADMIN");
  const prices = await db.utilityPrice.findMany({ orderBy: { effectiveFrom: "desc" } });
  return NextResponse.json(prices);
}

export async function POST(req: Request) {
  const user = await requireRole("ADMIN");
  const body = await req.json();
  const { type, unitPrice, effectiveFrom } = body;

  if (!type || !unitPrice || !effectiveFrom) {
    return NextResponse.json({ error: "Vui lòng điền đầy đủ thông tin" }, { status: 400 });
  }

  if (!["ELECTRICITY", "WATER"].includes(type)) {
    return NextResponse.json({ error: "Loại dịch vụ không hợp lệ" }, { status: 400 });
  }

  const price = await db.utilityPrice.create({
    data: {
      type,
      unitPrice: Number(unitPrice),
      effectiveFrom: new Date(effectiveFrom),
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "UPDATE_UTILITY_PRICE",
      entityType: "UtilityPrice",
      entityId: price.id,
      payload: { type, unitPrice, effectiveFrom },
    },
  });

  return NextResponse.json(price, { status: 201 });
}

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

// POST: generate utility bill from two consecutive readings
export async function POST(req: Request) {
  const user = await requireRole("ADMIN");
  const body = await req.json();
  const { roomId, month, year } = body;

  if (!roomId || !month || !year) {
    return NextResponse.json({ error: "Vui lòng cung cấp phòng, tháng và năm" }, { status: 400 });
  }

  const m = Number(month);
  const y = Number(year);

  // Get current month reading
  const currentReading = await db.utilityReading.findUnique({
    where: { roomId_month_year: { roomId, month: m, year: y } },
  });
  if (!currentReading) {
    return NextResponse.json({ error: "Chưa có chỉ số tháng này. Vui lòng ghi chỉ số trước." }, { status: 400 });
  }

  // Get previous month reading
  const prevMonth = m === 1 ? 12 : m - 1;
  const prevYear = m === 1 ? y - 1 : y;
  const prevReading = await db.utilityReading.findUnique({
    where: { roomId_month_year: { roomId, month: prevMonth, year: prevYear } },
  });

  // Get latest utility prices
  const [electricityPrice, waterPrice] = await Promise.all([
    db.utilityPrice.findFirst({
      where: { type: "ELECTRICITY", effectiveFrom: { lte: new Date() } },
      orderBy: { effectiveFrom: "desc" },
    }),
    db.utilityPrice.findFirst({
      where: { type: "WATER", effectiveFrom: { lte: new Date() } },
      orderBy: { effectiveFrom: "desc" },
    }),
  ]);

  if (!electricityPrice || !waterPrice) {
    return NextResponse.json({ error: "Chưa cập nhật giá điện/nước. Vui lòng cập nhật giá trước." }, { status: 400 });
  }

  // Calculate consumption
  const prevElec = prevReading ? Number(prevReading.electricityIndex) : 0;
  const prevWater = prevReading ? Number(prevReading.waterIndex) : 0;
  const elecConsumption = Math.max(0, Number(currentReading.electricityIndex) - prevElec);
  const waterConsumption = Math.max(0, Number(currentReading.waterIndex) - prevWater);

  const totalElectricity = elecConsumption * Number(electricityPrice.unitPrice);
  const totalWater = waterConsumption * Number(waterPrice.unitPrice);
  const totalAmount = totalElectricity + totalWater;

  // Upsert bill
  const bill = await db.utilityBill.upsert({
    where: { roomId_month_year: { roomId, month: m, year: y } },
    create: {
      roomId,
      month: m,
      year: y,
      totalElectricity,
      totalWater,
      totalAmount,
      status: "UNPAID",
    },
    update: {
      totalElectricity,
      totalWater,
      totalAmount,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "GENERATE_UTILITY_BILL",
      entityType: "UtilityBill",
      entityId: bill.id,
      payload: { roomId, month: m, year: y, totalAmount },
    },
  });

  return NextResponse.json({ bill, elecConsumption, waterConsumption }, { status: 201 });
}

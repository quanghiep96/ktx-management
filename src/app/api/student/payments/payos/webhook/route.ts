import { NextRequest, NextResponse } from "next/server";
import payos from "@/lib/payos";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Verify webhook signature using PayOS SDK
    const webhookData = await payos.webhooks.verify(body);

    const { code, data } = webhookData as unknown as {
      code: string;
      data: { orderCode: number; amount: number; description: string };
    };

    if (code !== "00") {
      return NextResponse.json({ success: true });
    }

    // description contains "Tien phong <roomCode>" — find pending PAYOS payments by amount
    // that were recently created (within last 30 mins) to avoid false matches
    const thresholdTime = new Date(Date.now() - 30 * 60 * 1000);

    const payment = await db.payment.findFirst({
      where: {
        method: "PAYOS",
        status: "PENDING",
        amount: data.amount,
        createdAt: { gte: thresholdTime },
      },
      orderBy: { createdAt: "desc" },
    });

    if (payment) {
      await db.payment.update({
        where: { id: payment.id },
        data: { status: "CONFIRMED", confirmedAt: new Date() },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PayOS webhook error:", err);
    return NextResponse.json({ success: false }, { status: 400 });
  }
}

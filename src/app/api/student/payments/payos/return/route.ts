import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const paymentId = searchParams.get("paymentId");
  const code = searchParams.get("code");       // "00" = success
  const cancel = searchParams.get("cancel");   // "true" if user cancelled

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!paymentId) {
    return NextResponse.redirect(new URL("/student/payments?status=error", appUrl));
  }

  const isCancelled = cancel === "true";
  const isSuccess = code === "00" && !isCancelled;

  try {
    if (isSuccess) {
      await db.payment.update({
        where: { id: paymentId },
        data: { status: "CONFIRMED", confirmedAt: new Date() },
      });
      return NextResponse.redirect(new URL("/student/payments?status=success", appUrl));
    } else {
      await db.payment.update({
        where: { id: paymentId },
        data: { status: "REJECTED" },
      });
      const redirectStatus = isCancelled ? "cancelled" : "failed";
      return NextResponse.redirect(new URL(`/student/payments?status=${redirectStatus}`, appUrl));
    }
  } catch {
    return NextResponse.redirect(new URL("/student/payments?status=error", appUrl));
  }
}

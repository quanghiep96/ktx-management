import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();

  const parsed = z.object({ status: z.enum(["ACTIVE", "INACTIVE", "LOCKED"]) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  // Prevent self-lock
  if (id === actor.id) {
    return NextResponse.json({ error: "Không thể thay đổi trạng thái tài khoản của chính bạn" }, { status: 400 });
  }

  await db.user.update({ where: { id }, data: { status: parsed.data.status } });
  return NextResponse.json({ success: true });
}

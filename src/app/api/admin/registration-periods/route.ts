import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

const periodSchema = z.object({
  semesterId: z.string().min(1, "Vui lòng chọn học kỳ"),
  name: z.string().min(1, "Tên đợt không được để trống"),
  round: z.coerce.number().int().min(1).default(1),
  startDate: z.string().min(1, "Vui lòng chọn ngày bắt đầu"),
  endDate: z.string().min(1, "Vui lòng chọn ngày kết thúc"),
  status: z.enum(["UPCOMING", "OPEN", "ACTIVE", "CLOSED"]).default("UPCOMING"),
  allowedPriorityGroupIds: z.array(z.string()).nullable().optional(),
  description: z.string().optional().nullable(),
});

export async function GET() {
  await requireRole("ADMIN");
  const periods = await db.registrationPeriod.findMany({
    include: {
      semester: { select: { id: true, name: true } },
      _count: { select: { registrations: true } },
    },
    orderBy: [{ semester: { startDate: "desc" } }, { round: "asc" }],
  });
  return NextResponse.json(periods);
}

export async function POST(req: NextRequest) {
  await requireRole("ADMIN");
  const body = await req.json();
  const parsed = periodSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { startDate, endDate, allowedPriorityGroupIds, ...rest } = parsed.data;
  const period = await db.registrationPeriod.create({
    data: {
      ...rest,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      ...(allowedPriorityGroupIds != null
        ? { allowedPriorityGroupIds: allowedPriorityGroupIds as unknown as Parameters<typeof db.registrationPeriod.create>[0]["data"]["allowedPriorityGroupIds"] }
        : {}),
    },
    include: { semester: { select: { id: true, name: true } } },
  });
  return NextResponse.json(period, { status: 201 });
}

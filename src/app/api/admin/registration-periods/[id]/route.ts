import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  round: z.coerce.number().int().min(1).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.enum(["UPCOMING", "OPEN", "ACTIVE", "CLOSED"]).optional(),
  allowedPriorityGroupIds: z.array(z.string()).nullable().optional(),
  description: z.string().optional().nullable(),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { startDate, endDate, ...rest } = parsed.data;
  const { allowedPriorityGroupIds, ...restWithoutAllowed } = rest;
  const period = await db.registrationPeriod.update({
    where: { id },
    data: {
      ...restWithoutAllowed,
      ...(allowedPriorityGroupIds !== undefined
        ? { allowedPriorityGroupIds: allowedPriorityGroupIds === null ? null : allowedPriorityGroupIds as unknown as Parameters<typeof db.registrationPeriod.update>[0]["data"]["allowedPriorityGroupIds"] }
        : {}),
      ...(startDate ? { startDate: new Date(startDate) } : {}),
      ...(endDate ? { endDate: new Date(endDate) } : {}),
    } as Parameters<typeof db.registrationPeriod.update>[0]["data"],
    include: { semester: { select: { id: true, name: true } } },
  });
  return NextResponse.json(period);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;

  const hasRegistrations = await db.roomRegistration.findFirst({
    where: { registrationPeriodId: id },
  });
  if (hasRegistrations) {
    return NextResponse.json(
      { error: "Không thể xoá đợt đã có đơn đăng ký" },
      { status: 400 }
    );
  }

  await db.registrationPeriod.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

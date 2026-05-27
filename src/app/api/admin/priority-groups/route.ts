import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

const groupSchema = z.object({
  code: z.string().min(1, "Mã nhóm không được để trống"),
  name: z.string().min(1, "Tên nhóm không được để trống"),
  description: z.string().optional(),
  priorityScore: z.coerce.number().int().min(0).default(0),
  discountRate: z.coerce.number().min(0).max(100).default(0),
  priority: z.coerce.number().int().min(0).default(0),
  requiredDocuments: z
    .array(z.object({ name: z.string(), description: z.string() }))
    .optional(),
});

export async function GET() {
  await requireRole("ADMIN");
  const groups = await db.priorityGroup.findMany({
    orderBy: { priority: "desc" },
    include: { _count: { select: { students: true, applications: true } } },
  });
  return NextResponse.json(groups);
}

export async function POST(req: NextRequest) {
  await requireRole("ADMIN");
  const body = await req.json();
  const parsed = groupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const exists = await db.priorityGroup.findUnique({ where: { code: parsed.data.code } });
  if (exists) {
    return NextResponse.json({ error: "Mã nhóm đã tồn tại" }, { status: 400 });
  }

  const group = await db.priorityGroup.create({ data: parsed.data });
  return NextResponse.json(group, { status: 201 });
}

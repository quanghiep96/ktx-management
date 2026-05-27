import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

const updateSchema = z.object({
  code: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  priorityScore: z.coerce.number().int().min(0).optional(),
  discountRate: z.coerce.number().min(0).max(100).optional(),
  priority: z.coerce.number().int().min(0).optional(),
  requiredDocuments: z
    .array(z.object({ name: z.string(), description: z.string() }))
    .optional()
    .nullable(),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  if (parsed.data.code) {
    const conflict = await db.priorityGroup.findFirst({
      where: { code: parsed.data.code, NOT: { id } },
    });
    if (conflict) {
      return NextResponse.json({ error: "Mã nhóm đã tồn tại" }, { status: 400 });
    }
  }

  const group = await db.priorityGroup.update({ where: { id }, data: parsed.data as Parameters<typeof db.priorityGroup.update>[0]["data"] });
  return NextResponse.json(group);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;

  const inUse = await db.studentProfile.findFirst({ where: { priorityGroupId: id } });
  if (inUse) {
    return NextResponse.json(
      { error: "Không thể xoá nhóm đang có sinh viên thuộc diện này" },
      { status: 400 }
    );
  }

  await db.priorityGroup.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

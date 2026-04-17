import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";

const semesterSchema = z.object({
  name: z.string().min(3),
  startDate: z.string(),
  endDate: z.string(),
  status: z.enum(["UPCOMING", "ACTIVE", "CLOSED"]),
});

export async function POST(req: Request) {
  await requireRole("ADMIN");
  const body = await req.json();
  const parsed = semesterSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const semester = await db.semester.create({
    data: { ...parsed.data, startDate: new Date(parsed.data.startDate), endDate: new Date(parsed.data.endDate) },
  });
  return NextResponse.json(semester, { status: 201 });
}

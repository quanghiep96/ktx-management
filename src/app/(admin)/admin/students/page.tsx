import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { StudentsClient } from "@/features/students/students-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function StudentsList() {
  const [students, priorityGroups] = await Promise.all([
    db.studentProfile.findMany({
      include: {
        user: { select: { name: true, email: true, image: true, status: true, createdAt: true } },
        priorityGroup: true,
        contracts: {
          where: { status: "ACTIVE" },
          include: { room: { include: { building: true } } },
          take: 1,
        },
      },
      orderBy: { studentCode: "asc" },
    }),
    db.priorityGroup.findMany({ orderBy: { priority: "desc" } }),
  ]);

  return <StudentsClient students={serialize(students)} priorityGroups={serialize(priorityGroups)} />;
}

export default async function StudentsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Sinh viên" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <StudentsList />
        </Suspense>
      </div>
    </div>
  );
}

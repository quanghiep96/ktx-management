import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { StudentPriorityClient } from "@/features/priority/student-priority-client";
import { serialize } from "@/lib/utils/serialize";

export default async function Page() {
  const user = await getCurrentUser();

  const [priorityGroups, student] = await Promise.all([
    db.priorityGroup.findMany({ orderBy: { priority: "desc" } }),
    db.studentProfile.findUnique({
      where: { userId: user!.id },
      include: { priorityGroup: true },
    }),
  ]);

  const applications = student
    ? await db.priorityApplication.findMany({
        where: { studentId: student.id },
        include: {
          priorityGroup: { select: { id: true, name: true } },
          reviewedBy: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Đăng ký diện ưu tiên" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Đăng ký diện ưu tiên</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Đăng ký diện ưu tiên để được ưu tiên xét phòng và hưởng các chính sách miễn giảm phí ký túc xá.
          </p>
        </div>
        <StudentPriorityClient
          priorityGroups={serialize(priorityGroups)}
          currentApplications={serialize(applications)}
          currentPriorityGroup={serialize(student?.priorityGroup ?? null)}
        />
      </div>
    </div>
  );
}

import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminPriorityClient } from "@/features/priority/admin-priority-client";
import { AdminPriorityGroupsCrud } from "@/features/priority/admin-priority-groups-crud";
import { serialize } from "@/lib/utils/serialize";
import { PRIORITY_REQUIRED_DOCS } from "@/lib/priority-docs";
import { AdminPriorityPageTabs } from "@/features/priority/admin-priority-page-tabs";

export default async function Page() {
  const user = await getCurrentUser();

  const [rawGroups, applications] = await Promise.all([
    db.priorityGroup.findMany({
      orderBy: { priority: "desc" },
      include: { _count: { select: { students: true, applications: true } } },
    }),
    db.priorityApplication.findMany({
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            user: { select: { name: true, email: true } },
          },
        },
        priorityGroup: { select: { id: true, name: true } },
        reviewedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const priorityGroups = rawGroups.map((g) => ({
    ...g,
    requiredDocuments:
      (g.requiredDocuments as Array<{ name: string; description: string }> | null) ??
      (PRIORITY_REQUIRED_DOCS[g.id]?.map((d) => ({ name: d.name, description: d.description })) ?? null),
  }));

  const pendingCount = applications.filter((a) => a.status === "PENDING").length;

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Nhóm ưu tiên" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Quản lý nhóm ưu tiên</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Cấu hình diện ưu tiên và xét duyệt đơn đăng ký của sinh viên.
          </p>
        </div>
        <AdminPriorityPageTabs
          pendingCount={pendingCount}
          groupsContent={
            <AdminPriorityGroupsCrud initialGroups={serialize(priorityGroups)} />
          }
          applicationsContent={
            <AdminPriorityClient
              priorityGroups={serialize(priorityGroups)}
              applications={serialize(applications)}
            />
          }
        />
      </div>
    </div>
  );
}

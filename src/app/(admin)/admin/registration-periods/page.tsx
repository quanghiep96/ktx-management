import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminRegistrationPeriodsClient } from "@/features/registration-periods/admin-registration-periods-client";
import { serialize } from "@/lib/utils/serialize";

export default async function Page() {
  const user = await getCurrentUser();

  const [periods, semesters, priorityGroups] = await Promise.all([
    db.registrationPeriod.findMany({
      include: {
        semester: { select: { id: true, name: true } },
        _count: { select: { registrations: true } },
      },
      orderBy: [{ semester: { startDate: "desc" } }, { round: "asc" }],
    }),
    db.semester.findMany({ orderBy: { startDate: "desc" } }),
    db.priorityGroup.findMany({ orderBy: { priority: "desc" } }),
  ]);

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Đợt đăng ký" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Quản lý đợt đăng ký</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Tạo và phân chia đợt đăng ký theo học kỳ. Có thể giới hạn từng đợt chỉ cho sinh viên thuộc diện ưu tiên cụ thể.
          </p>
        </div>
        <AdminRegistrationPeriodsClient
          initialPeriods={serialize(periods)}
          semesters={serialize(semesters)}
          priorityGroups={serialize(priorityGroups)}
        />
      </div>
    </div>
  );
}

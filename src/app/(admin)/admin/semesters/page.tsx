import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { SemestersClient } from "@/features/master-data/semesters-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function SemestersList() {
  const semesters = await db.semester.findMany({
    include: { _count: { select: { registrationPeriods: true, registrations: true } } },
    orderBy: { startDate: "desc" },
  });
  return <SemestersClient semesters={serialize(semesters)} />;
}

export default async function SemestersPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Học kỳ" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <SemestersList />
        </Suspense>
      </div>
    </div>
  );
}

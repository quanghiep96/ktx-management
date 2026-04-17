import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { ViolationsClient } from "@/features/violations/violations-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function ViolationsList() {
  const violations = await db.violation.findMany({
    include: {
      student: { include: { user: { select: { name: true, email: true } } } },
      disciplinaryAction: true,
    },
    orderBy: { occurredAt: "desc" },
  });
  return <ViolationsClient violations={serialize(violations)} />;
}

export default async function ViolationsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Vi phạm" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <ViolationsList />
        </Suspense>
      </div>
    </div>
  );
}

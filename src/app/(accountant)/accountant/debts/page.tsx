import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { DebtManagementClient } from "@/features/payments/debt-management-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function DebtsList() {
  const debts = await db.debt.findMany({
    include: {
      student: { include: { user: { select: { name: true, email: true } } } },
    },
    orderBy: { dueDate: "asc" },
  });
  return <DebtManagementClient debts={serialize(debts)} />;
}

export default async function AccountantDebtsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/accountant/dashboard" },
          { label: "Quản lý công nợ" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <DebtsList />
        </Suspense>
      </div>
    </div>
  );
}

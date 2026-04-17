import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { PaymentsAdminClient } from "@/features/payments/payments-admin-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function PaymentsList() {
  const payments = await db.payment.findMany({
    include: {
      student: { include: { user: { select: { name: true, email: true } } } },
      contract: { include: { room: { include: { building: true } } } },
      confirmedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return <PaymentsAdminClient payments={serialize(payments)} />;
}

export default async function AccountantPaymentsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/accountant/dashboard" },
          { label: "Xác nhận thanh toán" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <PaymentsList />
        </Suspense>
      </div>
    </div>
  );
}

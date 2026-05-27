import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { StudentPaymentsClient } from "@/features/payments/student-payments-client";
import { serialize } from "@/lib/utils/serialize";
import { Skeleton } from "@/components/ui/skeleton";

async function PaymentsContent() {
  const user = await getCurrentUser();
  const profile = await db.studentProfile.findUnique({ where: { userId: user!.id } });

  const [contracts, payments] = await Promise.all([
    profile
      ? db.rentalContract.findMany({
          where: { studentId: profile.id, status: "ACTIVE" },
          include: { room: { include: { building: true } } },
        })
      : [],
    profile
      ? db.payment.findMany({
          where: { studentId: profile.id },
          orderBy: { createdAt: "desc" },
          take: 20,
        })
      : [],
  ]);

  return (
    <StudentPaymentsClient
      contracts={serialize(contracts)}
      payments={serialize(payments)}
    />
  );
}

export default async function StudentPaymentsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Thanh toán" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <PaymentsContent />
        </Suspense>
      </div>
    </div>
  );
}

import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { EmptyState } from "@/components/shared/empty-state";
import { FileText } from "lucide-react";
import { serialize } from "@/lib/utils/serialize";
import { StudentContractsClient } from "@/features/contracts/student-contracts-client";

export default async function StudentContractsPage() {
  const user = await getCurrentUser();

  const profile = await db.studentProfile.findUnique({ where: { userId: user!.id } });
  const contracts = profile
    ? await db.rentalContract.findMany({
        where: { studentId: profile.id },
        include: {
          room: { include: { building: true } },
          extensions: { orderBy: { createdAt: "desc" }, take: 5 },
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
          { label: "Hợp đồng thuê" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        {contracts.length === 0 ? (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-[var(--foreground)]">Hợp đồng thuê phòng</h1>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">Lịch sử hợp đồng thuê phòng của bạn</p>
            </div>
            <EmptyState
              icon={FileText}
              title="Chưa có hợp đồng nào"
              description="Bạn chưa có hợp đồng thuê phòng. Hãy đăng ký phòng để bắt đầu."
              action={{ label: "Xem phòng trống", href: "/student/rooms" }}
            />
          </>
        ) : (
          <StudentContractsClient contracts={serialize(contracts)} />
        )}
      </div>
    </div>
  );
}

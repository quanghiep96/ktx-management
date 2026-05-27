import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { EmptyState } from "@/components/shared/empty-state";
import { Zap } from "lucide-react";
import { serialize } from "@/lib/utils/serialize";
import { Skeleton } from "@/components/ui/skeleton";
import { StudentUtilitiesClient } from "@/features/utilities/student-utilities-client";

async function UtilitiesContent() {
  const user = await getCurrentUser();
  const profile = await db.studentProfile.findUnique({ where: { userId: user!.id } });

  const activeContract = profile
    ? await db.rentalContract.findFirst({
        where: { studentId: profile.id, status: "ACTIVE" },
        include: { room: { include: { building: true } } },
      })
    : null;

  if (!activeContract) {
    return (
      <EmptyState
        icon={Zap}
        title="Chưa có hợp đồng thuê phòng"
        description="Bạn cần có hợp đồng thuê phòng để xem thông tin điện nước"
      />
    );
  }

  const [bills, readings, prices] = await Promise.all([
    db.utilityBill.findMany({
      where: { roomId: activeContract.roomId },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      take: 12,
    }),
    db.utilityReading.findMany({
      where: { roomId: activeContract.roomId },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      take: 13,
    }),
    db.utilityPrice.findMany({ orderBy: { effectiveFrom: "desc" } }),
  ]);

  const electricityPrice = prices.find((p) => p.type === "ELECTRICITY");
  const waterPrice = prices.find((p) => p.type === "WATER");

  return (
    <StudentUtilitiesClient
      roomCode={activeContract.room.code}
      buildingName={activeContract.room.building.name}
      bills={serialize(bills)}
      readings={serialize(readings)}
      electricityPrice={electricityPrice ? Number(electricityPrice.unitPrice) : null}
      waterPrice={waterPrice ? Number(waterPrice.unitPrice) : null}
    />
  );
}

export default async function StudentUtilitiesPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[{ label: "Tổng quan", href: "/student/dashboard" }, { label: "Điện nước" }]}
      />
      <div className="flex-1 overflow-y-auto p-6 max-w-3xl mx-auto w-full">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <UtilitiesContent />
        </Suspense>
      </div>
    </div>
  );
}

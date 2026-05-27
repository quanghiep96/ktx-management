import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { AdminUtilitiesClient } from "@/features/utilities/admin-utilities-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function UtilitiesContent() {
  const [rooms, prices, readings, bills] = await Promise.all([
    db.room.findMany({
      include: { building: true },
      orderBy: { code: "asc" },
    }),
    db.utilityPrice.findMany({ orderBy: { effectiveFrom: "desc" } }),
    db.utilityReading.findMany({
      include: {
        room: { include: { building: true } },
        recordedBy: { select: { name: true } },
      },
      orderBy: [{ year: "desc" }, { month: "desc" }, { recordedAt: "desc" }],
    }),
    db.utilityBill.findMany({
      include: { room: { include: { building: true } } },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    }),
  ]);

  const electricityPrice = prices.find((p) => p.type === "ELECTRICITY") ?? null;
  const waterPrice = prices.find((p) => p.type === "WATER") ?? null;

  return (
    <AdminUtilitiesClient
      rooms={serialize(rooms)}
      prices={serialize(prices)}
      readings={serialize(readings)}
      bills={serialize(bills)}
      electricityPrice={electricityPrice ? serialize(electricityPrice) : null}
      waterPrice={waterPrice ? serialize(waterPrice) : null}
    />
  );
}

export default async function UtilitiesPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[{ label: "Tổng quan", href: "/admin/dashboard" }, { label: "Dịch vụ điện nước" }]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <UtilitiesContent />
        </Suspense>
      </div>
    </div>
  );
}

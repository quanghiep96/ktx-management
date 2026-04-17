import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { PageHeader } from "@/components/shared/page-header";
import { getCurrentUser } from "@/lib/auth/session";
import { BuildingsClient } from "@/features/master-data/buildings-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function BuildingsList() {
  const buildings = await db.building.findMany({
    include: {
      _count: { select: { rooms: true } },
      rooms: { select: { capacity: true, occupancy: true, status: true } },
    },
    orderBy: { code: "asc" },
  });

  const data = buildings.map((b) => ({
    ...b,
    totalCapacity: b.rooms.reduce((s, r) => s + r.capacity, 0),
    totalOccupancy: b.rooms.reduce((s, r) => s + r.occupancy, 0),
    roomCount: b._count.rooms,
  }));

  return <BuildingsClient buildings={serialize(data)} />;
}

export default async function BuildingsPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Tòa nhà" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <BuildingsList />
        </Suspense>
      </div>
    </div>
  );
}

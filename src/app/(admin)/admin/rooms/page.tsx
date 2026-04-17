import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { RoomsClient } from "@/features/master-data/rooms-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function RoomsList() {
  const [rooms, buildings] = await Promise.all([
    db.room.findMany({
      include: { building: true },
      orderBy: [{ buildingId: "asc" }, { floor: "asc" }, { code: "asc" }],
    }),
    db.building.findMany({ where: { status: "ACTIVE" }, orderBy: { code: "asc" } }),
  ]);

  return <RoomsClient rooms={serialize(rooms)} buildings={serialize(buildings)} />;
}

export default async function RoomsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Phòng ở" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <RoomsList />
        </Suspense>
      </div>
    </div>
  );
}

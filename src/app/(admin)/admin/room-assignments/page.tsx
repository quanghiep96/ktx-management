import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { RoomAssignmentsClient } from "@/features/master-data/room-assignments-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function RoomAssignmentsList() {
  const [assignments, students, availableRooms] = await Promise.all([
    db.roomAssignment.findMany({
      include: {
        student: {
          include: { user: { select: { name: true, email: true, image: true } } },
        },
        room: { include: { building: true } },
      },
      orderBy: { assignedAt: "desc" },
    }),
    db.studentProfile.findMany({
      include: { user: { select: { name: true, email: true, image: true } } },
      orderBy: { studentCode: "asc" },
    }),
    db.room.findMany({
      where: { status: "AVAILABLE" },
      include: { building: true },
      orderBy: { code: "asc" },
    }),
  ]);

  return (
    <RoomAssignmentsClient
      assignments={serialize(assignments)}
      students={serialize(students)}
      availableRooms={serialize(availableRooms)}
    />
  );
}

export default async function RoomAssignmentsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Xếp phòng" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <RoomAssignmentsList />
        </Suspense>
      </div>
    </div>
  );
}

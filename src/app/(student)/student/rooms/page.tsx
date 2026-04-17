import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { StudentRoomsClient } from "@/features/rooms/student-rooms-client";
import { serialize } from "@/lib/utils/serialize";

export default async function StudentRoomsPage() {
  const user = await getCurrentUser();

  const [rooms, semesters, openPeriod, studentProfile] = await Promise.all([
    db.room.findMany({
      where: { status: { in: ["AVAILABLE", "FULL"] } },
      include: { building: true },
      orderBy: [{ buildingId: "asc" }, { floor: "asc" }, { code: "asc" }],
    }),
    db.semester.findMany({ where: { status: "ACTIVE" }, orderBy: { startDate: "desc" }, take: 1 }),
    db.registrationPeriod.findFirst({ where: { status: "OPEN" } }),
    db.studentProfile.findUnique({ where: { userId: user!.id } }),
  ]);

  // Check if student is banned from registration
  const isBanned = await db.disciplinaryAction.findFirst({
    where: {
      blockReRegistration: true,
      violation: { studentId: studentProfile?.id ?? "" },
      OR: [{ actionEnd: null }, { actionEnd: { gte: new Date() } }],
    },
  });

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Danh sách phòng" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <StudentRoomsClient
          rooms={serialize(rooms)}
          activeSemester={semesters[0] ? serialize(semesters[0]) : null}
          openPeriod={openPeriod ? serialize(openPeriod) : null}
          studentProfileId={studentProfile?.id ?? null}
          isBanned={!!isBanned}
        />
      </div>
    </div>
  );
}

import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { serialize } from "@/lib/utils/serialize";
import { StudentProfileEditClient } from "@/features/students/student-profile-edit-client";

export default async function StudentProfileEditPage() {
  const user = await getCurrentUser();

  const fullUser = await db.user.findUnique({
    where: { id: user!.id },
    include: { studentProfile: true },
  });

  const profile = fullUser?.studentProfile;

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Hồ sơ cá nhân", href: "/student/profile" },
          { label: "Chỉnh sửa" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-xl mx-auto">
          <StudentProfileEditClient
            profile={
              profile
                ? serialize({
                    name: fullUser?.name ?? "",
                    phone: profile.phone,
                    address: profile.address,
                    emergencyContact: profile.emergencyContact,
                    dateOfBirth: profile.dateOfBirth,
                  })
                : null
            }
          />
        </div>
      </div>
    </div>
  );
}

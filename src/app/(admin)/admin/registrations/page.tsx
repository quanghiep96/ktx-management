import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { RegistrationsClient } from "@/features/registrations/registrations-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function RegistrationsList() {
  const registrations = await db.roomRegistration.findMany({
    include: {
      student: {
        include: { user: { select: { name: true, email: true, image: true } } },
      },
      room: { include: { building: true } },
      semester: true,
    },
    orderBy: { submittedAt: "desc" },
  });
  return <RegistrationsClient registrations={serialize(registrations)} />;
}

export default async function RegistrationsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Duyệt đăng ký" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <RegistrationsList />
        </Suspense>
      </div>
    </div>
  );
}

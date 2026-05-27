import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { ContractsClient } from "@/features/contracts/contracts-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function ContractsList() {
  const [contracts, extensionRequests, students, rooms] = await Promise.all([
    db.rentalContract.findMany({
      include: {
        student: { include: { user: { select: { name: true, email: true } } } },
        room: { include: { building: true } },
        extensions: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.contractExtensionRequest.findMany({
      include: {
        contract: {
          include: {
            student: { include: { user: { select: { name: true, email: true } } } },
            room: { include: { building: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.studentProfile.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { studentCode: "asc" },
    }),
    db.room.findMany({
      include: { building: true },
      orderBy: { code: "asc" },
    }),
  ]);

  return (
    <ContractsClient
      contracts={serialize(contracts)}
      extensionRequests={serialize(extensionRequests)}
      students={serialize(students)}
      rooms={serialize(rooms)}
    />
  );
}

export default async function ContractsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[{ label: "Tổng quan", href: "/admin/dashboard" }, { label: "Hợp đồng" }]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <ContractsList />
        </Suspense>
      </div>
    </div>
  );
}

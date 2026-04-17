import { Suspense } from "react";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { AccountsClient } from "@/features/accounts/accounts-client";
import { Skeleton } from "@/components/ui/skeleton";
import { serialize } from "@/lib/utils/serialize";

async function AccountsList() {
  const users = await db.user.findMany({
    include: { studentProfile: { select: { studentCode: true, faculty: true } } },
    orderBy: { createdAt: "desc" },
  });
  return <AccountsClient users={serialize(users)} />;
}

export default async function AccountsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar user={user!} breadcrumbs={[{ label: "Tổng quan", href: "/admin/dashboard" }, { label: "Tài khoản" }]} />
      <div className="flex-1 overflow-y-auto p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <AccountsList />
        </Suspense>
      </div>
    </div>
  );
}

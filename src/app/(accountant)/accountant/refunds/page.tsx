import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { ComingSoon } from "@/components/shared/coming-soon";

export default async function RefundsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar user={user!} breadcrumbs={[{ label: "Tổng quan", href: "/accountant/dashboard" }, { label: "Hoàn tiền" }]} />
      <div className="flex-1 overflow-y-auto p-6">
        <ComingSoon title="Quản lý hoàn tiền" description="Tính năng này sẽ sớm được bổ sung." />
      </div>
    </div>
  );
}

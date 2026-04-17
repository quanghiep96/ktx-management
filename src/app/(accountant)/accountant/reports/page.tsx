import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { ComingSoon } from "@/components/shared/coming-soon";

export default async function AccountantReportsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar user={user!} breadcrumbs={[{ label: "Tổng quan", href: "/accountant/dashboard" }, { label: "Báo cáo doanh thu" }]} />
      <div className="flex-1 overflow-y-auto p-6">
        <ComingSoon title="Báo cáo doanh thu" description="Tính năng báo cáo chi tiết đang được phát triển." />
      </div>
    </div>
  );
}

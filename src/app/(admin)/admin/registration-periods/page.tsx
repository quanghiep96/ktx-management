import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { ComingSoon } from "@/components/shared/coming-soon";

export default async function Page() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col h-full">
      <Topbar user={user!} breadcrumbs={[{ label: "Tổng quan", href: "/admin/dashboard" }, { label: "Module" }]} />
      <div className="flex-1 overflow-y-auto p-6">
        <ComingSoon title="Đang phát triển" description="Tính năng này sẽ sớm được bổ sung." />
      </div>
    </div>
  );
}

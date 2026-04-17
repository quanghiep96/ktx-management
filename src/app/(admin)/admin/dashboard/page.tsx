import { Suspense } from "react";
import {
  BedDouble,
  Users,
  ClipboardList,
  CreditCard,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatsCard } from "@/components/shared/stats-card";
import { Topbar } from "@/components/shared/topbar";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { RevenueChart } from "@/features/dashboard/revenue-chart";
import { OccupancyChart } from "@/features/dashboard/occupancy-chart";
import { getAdminDashboardData } from "@/features/dashboard/admin-dashboard-data";
import { getCurrentUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, REGISTRATION_STATUS_LABELS } from "@/lib/utils";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardContent() {
  const { stats, recentRegistrations, revenueChartData, buildingChartData } =
    await getAdminDashboardData();

  return (
    <>
      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatsCard
          title="Tổng số phòng"
          value={stats.totalRooms}
          subtitle={`${stats.availableRooms} phòng còn trống`}
          icon={BedDouble}
          color="blue"
        />
        <StatsCard
          title="Tỷ lệ lấp đầy"
          value={`${stats.occupancyRate}%`}
          subtitle={`${stats.occupiedRooms}/${stats.totalRooms} phòng`}
          icon={TrendingUp}
          color="green"
        />
        <StatsCard
          title="Sinh viên đang ở"
          value={stats.activeStudents}
          icon={Users}
          color="purple"
        />
        <StatsCard
          title="Chờ duyệt"
          value={stats.pendingRegistrations}
          subtitle="Đơn đăng ký mới"
          icon={ClipboardList}
          color="amber"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatsCard
          title="Hợp đồng đang hiệu lực"
          value={stats.activeContracts}
          icon={CheckCircle2}
          color="green"
        />
        <StatsCard
          title="Chờ xác nhận TT"
          value={stats.pendingPayments}
          icon={CreditCard}
          color="blue"
        />
        <StatsCard
          title="Công nợ chưa thanh toán"
          value={formatCurrency(stats.unpaidDebts)}
          icon={AlertTriangle}
          color="red"
        />
        <StatsCard
          title="Hợp đồng sắp hết hạn"
          value="—"
          subtitle="Trong 30 ngày tới"
          icon={Clock}
          color="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Doanh thu theo tháng</CardTitle>
          </CardHeader>
          <CardContent>
            {revenueChartData.length > 0 ? (
              <RevenueChart data={revenueChartData} />
            ) : (
              <div className="h-[260px] flex items-center justify-center text-[var(--muted-foreground)] text-sm">
                Chưa có dữ liệu doanh thu
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Tỷ lệ lấp đầy theo tòa nhà</CardTitle>
          </CardHeader>
          <CardContent>
            {buildingChartData.length > 0 ? (
              <OccupancyChart data={buildingChartData} />
            ) : (
              <div className="h-[260px] flex items-center justify-center text-[var(--muted-foreground)] text-sm">
                Chưa có dữ liệu tòa nhà
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Registrations */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Đơn đăng ký gần đây</CardTitle>
          <Link
            href="/admin/registrations"
            className="text-sm text-[var(--primary)] hover:underline"
          >
            Xem tất cả →
          </Link>
        </CardHeader>
        <CardContent>
          {recentRegistrations.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)] py-4 text-center">
              Chưa có đơn đăng ký
            </p>
          ) : (
            <div className="space-y-3">
              {recentRegistrations.map((reg) => (
                <div
                  key={reg.id}
                  className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[var(--primary-soft)] flex items-center justify-center text-xs font-medium text-[var(--primary)]">
                      {reg.student.user.name?.charAt(0) ?? "?"}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{reg.student.user.name}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Phòng {reg.room.code} - {reg.room.building.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[var(--muted-foreground)]">
                      {formatDateTime(reg.submittedAt)}
                    </span>
                    <Badge
                      variant={
                        reg.status === "APPROVED"
                          ? "success"
                          : reg.status === "REJECTED"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {REGISTRATION_STATUS_LABELS[reg.status]}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[{ label: "Tổng quan" }]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <PageHeader
          title="Tổng quan"
          description="Chào mừng trở lại! Đây là tổng quan hệ thống KTX."
        />
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-6">
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
              </div>
            </div>
          }
        >
          <DashboardContent />
        </Suspense>
      </div>
    </div>
  );
}

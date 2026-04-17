import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { RevenueChart } from "@/features/dashboard/revenue-chart";
import { OccupancyChart } from "@/features/dashboard/occupancy-chart";
import { formatCurrency } from "@/lib/utils";

async function getReportData() {
  const [
    roomsByStatus,
    buildingStats,
    studentsByFaculty,
    studentsByGender,
    revenueData,
    totalStudents,
    totalRooms,
  ] = await Promise.all([
    db.room.groupBy({ by: ["status"], _count: { id: true } }),
    db.building.findMany({
      include: {
        rooms: { select: { capacity: true, occupancy: true, status: true } },
      },
    }),
    db.studentProfile.groupBy({ by: ["faculty"], _count: { id: true }, orderBy: { _count: { id: "desc" } }, take: 10 }),
    db.studentProfile.groupBy({ by: ["gender"], _count: { id: true } }),
    db.payment.findMany({
      where: {
        status: "CONFIRMED",
        confirmedAt: { gte: new Date(new Date().setMonth(new Date().getMonth() - 6)) },
      },
      select: { amount: true, confirmedAt: true },
    }),
    db.studentProfile.count({ where: { onboardingDone: true } }),
    db.room.count(),
  ]);

  const monthlyRevenue: Record<string, number> = {};
  for (const p of revenueData) {
    if (!p.confirmedAt) continue;
    const key = `${p.confirmedAt.getFullYear()}-${String(p.confirmedAt.getMonth() + 1).padStart(2, "0")}`;
    monthlyRevenue[key] = (monthlyRevenue[key] ?? 0) + Number(p.amount);
  }

  const revenueChartData = Object.entries(monthlyRevenue)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, revenue]) => {
      const [year, m] = month.split("-");
      return { month: `T${parseInt(m)}/${year}`, revenue };
    });

  const buildingChartData = buildingStats.map((b) => ({
    name: b.name,
    total: b.rooms.reduce((s, r) => s + r.capacity, 0),
    occupied: b.rooms.reduce((s, r) => s + r.occupancy, 0),
  }));

  const totalOccupied = buildingStats.reduce(
    (s, b) => s + b.rooms.reduce((ss, r) => ss + r.occupancy, 0), 0
  );
  const totalCapacity = buildingStats.reduce(
    (s, b) => s + b.rooms.reduce((ss, r) => ss + r.capacity, 0), 0
  );

  return {
    roomsByStatus,
    buildingChartData,
    studentsByFaculty,
    studentsByGender,
    revenueChartData,
    totalStudents,
    totalRooms,
    totalOccupied,
    totalCapacity,
    occupancyRate: totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0,
    totalRevenue: revenueData.reduce((s, p) => s + Number(p.amount), 0),
  };
}

export default async function ReportsPage() {
  const user = await getCurrentUser();
  const data = await getReportData();

  const GENDER_MAP: Record<string, string> = { MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác" };
  const STATUS_MAP: Record<string, string> = {
    AVAILABLE: "Còn trống", FULL: "Đầy", UNDER_MAINTENANCE: "Bảo trì", CLOSED: "Đóng"
  };
  const STATUS_COLORS: Record<string, string> = {
    AVAILABLE: "text-green-600", FULL: "text-blue-600", UNDER_MAINTENANCE: "text-amber-600", CLOSED: "text-red-600"
  };

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Báo cáo & Thống kê" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <PageHeader
          title="Báo cáo & Thống kê"
          description="Tổng quan toàn hệ thống"
        />

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Tổng sinh viên", value: data.totalStudents },
            { label: "Tổng phòng", value: data.totalRooms },
            { label: "Tỷ lệ lấp đầy", value: `${data.occupancyRate}%` },
            { label: "Doanh thu 6 tháng", value: formatCurrency(data.totalRevenue) },
          ].map((item) => (
            <Card key={item.label}>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-[var(--primary)]">{item.value}</p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">{item.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Doanh thu 6 tháng gần nhất</CardTitle></CardHeader>
            <CardContent>
              {data.revenueChartData.length > 0 ? (
                <RevenueChart data={data.revenueChartData} />
              ) : (
                <div className="h-[260px] flex items-center justify-center text-[var(--muted-foreground)] text-sm">Chưa có dữ liệu</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Lấp đầy theo tòa nhà</CardTitle></CardHeader>
            <CardContent>
              <OccupancyChart data={data.buildingChartData} />
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Rooms by Status */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Phòng theo trạng thái</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.roomsByStatus.map((item) => (
                  <div key={item.status} className="flex justify-between items-center">
                    <span className={`text-sm ${STATUS_COLORS[item.status] ?? "text-slate-600"}`}>
                      {STATUS_MAP[item.status] ?? item.status}
                    </span>
                    <span className="font-semibold">{item._count.id} phòng</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Students by Gender */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Sinh viên theo giới tính</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.studentsByGender.map((item) => (
                  <div key={item.gender} className="flex justify-between items-center">
                    <span className="text-sm">{GENDER_MAP[item.gender] ?? item.gender}</span>
                    <span className="font-semibold">{item._count.id} SV</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Students by Faculty */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Sinh viên theo khoa (top 5)</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.studentsByFaculty.slice(0, 5).map((item) => (
                  <div key={item.faculty} className="flex justify-between items-center">
                    <span className="text-sm truncate mr-2">{item.faculty}</span>
                    <span className="font-semibold shrink-0">{item._count.id} SV</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

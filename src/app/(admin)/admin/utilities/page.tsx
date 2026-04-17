import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Zap, Droplets } from "lucide-react";

export default async function UtilitiesPage() {
  const user = await getCurrentUser();

  const [prices, recentReadings, recentBills] = await Promise.all([
    db.utilityPrice.findMany({ orderBy: { effectiveFrom: "desc" } }),
    db.utilityReading.findMany({
      include: { room: { include: { building: true } }, recordedBy: { select: { name: true } } },
      orderBy: { recordedAt: "desc" },
      take: 10,
    }),
    db.utilityBill.findMany({
      include: { room: { include: { building: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const electricityPrice = prices.find((p) => p.type === "ELECTRICITY");
  const waterPrice = prices.find((p) => p.type === "WATER");

  return (
    <div className="flex flex-col h-full">
      <Topbar user={user!} breadcrumbs={[{ label: "Tổng quan", href: "/admin/dashboard" }, { label: "Dịch vụ điện nước" }]} />
      <div className="flex-1 overflow-y-auto p-6">
        <PageHeader title="Quản lý dịch vụ điện nước" description="Theo dõi giá, chỉ số và hóa đơn điện nước" />

        {/* Current Prices */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-yellow-100 flex items-center justify-center">
                <Zap className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Giá điện hiện tại</p>
                <p className="text-xl font-bold">
                  {electricityPrice ? formatCurrency(electricityPrice.unitPrice) + "/kWh" : "Chưa cập nhật"}
                </p>
                {electricityPrice && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Hiệu lực từ {formatDate(electricityPrice.effectiveFrom)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Droplets className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Giá nước hiện tại</p>
                <p className="text-xl font-bold">
                  {waterPrice ? formatCurrency(waterPrice.unitPrice) + "/m³" : "Chưa cập nhật"}
                </p>
                {waterPrice && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Hiệu lực từ {formatDate(waterPrice.effectiveFrom)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Readings */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Chỉ số gần đây</CardTitle></CardHeader>
            <CardContent>
              {recentReadings.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)] text-center py-6">Chưa có chỉ số nào</p>
              ) : (
                <div className="space-y-3">
                  {recentReadings.map((r) => (
                    <div key={r.id} className="flex justify-between items-center py-2 border-b last:border-0">
                      <div>
                        <p className="font-medium text-sm">{r.room.code} - {r.room.building.name}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">T{r.month}/{r.year}</p>
                      </div>
                      <div className="text-right text-xs text-[var(--muted-foreground)]">
                        <p>Điện: {r.electricityIndex.toString()}</p>
                        <p>Nước: {r.waterIndex.toString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Bills */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Hóa đơn gần đây</CardTitle></CardHeader>
            <CardContent>
              {recentBills.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)] text-center py-6">Chưa có hóa đơn nào</p>
              ) : (
                <div className="space-y-3">
                  {recentBills.map((b) => (
                    <div key={b.id} className="flex justify-between items-center py-2 border-b last:border-0">
                      <div>
                        <p className="font-medium text-sm">{b.room.code} - {b.room.building.name}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">T{b.month}/{b.year}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm">{formatCurrency(b.totalAmount)}</p>
                        <Badge variant={b.status === "PAID" ? "success" : "warning"} className="text-xs">
                          {b.status === "PAID" ? "Đã trả" : "Chưa trả"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

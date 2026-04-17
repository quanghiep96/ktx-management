import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Zap } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default async function StudentUtilitiesPage() {
  const user = await getCurrentUser();
  const profile = await db.studentProfile.findUnique({ where: { userId: user!.id } });

  const activeContract = profile
    ? await db.rentalContract.findFirst({
        where: { studentId: profile.id, status: "ACTIVE" },
        include: { room: true },
      })
    : null;

  const bills = activeContract
    ? await db.utilityBill.findMany({
        where: { roomId: activeContract.roomId },
        orderBy: [{ year: "desc" }, { month: "desc" }],
        take: 12,
      })
    : [];

  const readings = activeContract
    ? await db.utilityReading.findMany({
        where: { roomId: activeContract.roomId },
        orderBy: [{ year: "desc" }, { month: "desc" }],
        take: 6,
      })
    : [];

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[{ label: "Tổng quan", href: "/student/dashboard" }, { label: "Điện nước" }]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Phí dịch vụ điện nước</h1>
          {activeContract && (
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Phòng {activeContract.room.code}</p>
          )}
        </div>

        {!activeContract ? (
          <EmptyState
            icon={Zap}
            title="Chưa có hợp đồng thuê phòng"
            description="Bạn cần có hợp đồng thuê phòng để xem thông tin điện nước"
          />
        ) : bills.length === 0 ? (
          <EmptyState
            icon={Zap}
            title="Chưa có hóa đơn điện nước"
            description="Hóa đơn điện nước của phòng bạn sẽ xuất hiện tại đây"
          />
        ) : (
          <div className="space-y-4">
            {bills.map((bill) => (
              <Card key={bill.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-base">Tháng {bill.month}/{bill.year}</CardTitle>
                    <Badge variant={bill.status === "PAID" ? "success" : "warning"}>
                      {bill.status === "PAID" ? "Đã thanh toán" : "Chưa thanh toán"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-[var(--muted-foreground)]">Tiền điện</p>
                      <p className="font-medium">{formatCurrency(bill.totalElectricity)}</p>
                    </div>
                    <div>
                      <p className="text-[var(--muted-foreground)]">Tiền nước</p>
                      <p className="font-medium">{formatCurrency(bill.totalWater)}</p>
                    </div>
                    <div>
                      <p className="text-[var(--muted-foreground)]">Tổng cộng</p>
                      <p className="font-bold text-[var(--primary)]">{formatCurrency(bill.totalAmount)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FileText, BedDouble } from "lucide-react";
import { CONTRACT_STATUS_LABELS, formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";

export default async function StudentContractsPage() {
  const user = await getCurrentUser();

  const profile = await db.studentProfile.findUnique({ where: { userId: user!.id } });
  const contracts = profile
    ? await db.rentalContract.findMany({
        where: { studentId: profile.id },
        include: { room: { include: { building: true } } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Hợp đồng thuê" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Hợp đồng thuê phòng</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">Lịch sử hợp đồng thuê phòng của bạn</p>
        </div>

        {contracts.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Chưa có hợp đồng nào"
            description="Bạn chưa có hợp đồng thuê phòng. Hãy đăng ký phòng để bắt đầu."
            action={{ label: "Xem phòng trống", href: "/student/rooms" }}
          />
        ) : (
          <div className="space-y-4">
            {contracts.map((contract) => (
              <Card key={contract.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BedDouble className="h-5 w-5 text-[var(--primary)]" />
                      Phòng {contract.room.code} - {contract.room.building.name}
                    </CardTitle>
                    <Badge
                      variant={
                        contract.status === "ACTIVE" ? "success" :
                        contract.status === "EXPIRED" ? "secondary" :
                        contract.status === "TERMINATED" ? "destructive" : "outline"
                      }
                    >
                      {CONTRACT_STATUS_LABELS[contract.status]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      ["Ngày bắt đầu", formatDate(contract.startDate)],
                      ["Ngày kết thúc", formatDate(contract.endDate)],
                      ["Tiền thuê/tháng", formatCurrency(contract.monthlyRent)],
                      ["Tòa nhà", contract.room.building.name],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-xs text-[var(--muted-foreground)]">{label}</p>
                        <p className="text-sm font-medium mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                  {contract.status === "ACTIVE" && (
                    <div className="mt-4 pt-4 border-t flex gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href="/student/payments">Thanh toán tiền phòng</Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

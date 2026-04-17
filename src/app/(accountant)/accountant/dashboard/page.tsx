import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { PageHeader } from "@/components/shared/page-header";
import { StatsCard } from "@/components/shared/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreditCard, ClipboardList, RotateCcw, TrendingUp, ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatCurrency, formatDateTime, PAYMENT_STATUS_LABELS, DEBT_STATUS_LABELS } from "@/lib/utils";

async function getAccountantDashboardData() {
  const [
    pendingPayments,
    confirmedPaymentsThisMonth,
    unpaidDebts,
    pendingRefunds,
    recentPayments,
    topDebts,
  ] = await Promise.all([
    db.payment.count({ where: { status: "PENDING" } }),
    db.payment.aggregate({
      where: {
        status: "CONFIRMED",
        confirmedAt: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
      _sum: { amount: true },
    }),
    db.debt.aggregate({
      where: { status: "UNPAID" },
      _sum: { amount: true },
      _count: true,
    }),
    db.refund.count({ where: { status: "PENDING" } }),
    db.payment.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        student: { include: { user: true } },
        contract: { include: { room: true } },
      },
    }),
    db.debt.findMany({
      where: { status: "UNPAID" },
      take: 5,
      orderBy: { dueDate: "asc" },
      include: { student: { include: { user: true } } },
    }),
  ]);

  return {
    stats: {
      pendingPayments,
      confirmedRevenue: Number(confirmedPaymentsThisMonth._sum.amount ?? 0),
      unpaidDebtAmount: Number(unpaidDebts._sum.amount ?? 0),
      unpaidDebtCount: unpaidDebts._count,
      pendingRefunds,
    },
    recentPayments,
    topDebts,
  };
}

export default async function AccountantDashboardPage() {
  const user = await getCurrentUser();
  const { stats, recentPayments, topDebts } = await getAccountantDashboardData();

  return (
    <div className="flex flex-col h-full">
      <Topbar user={user!} breadcrumbs={[{ label: "Tổng quan" }]} />
      <div className="flex-1 overflow-y-auto p-6">
        <PageHeader
          title="Tổng quan Kế toán"
          description="Quản lý thanh toán, công nợ và hoàn tiền"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatsCard
            title="Chờ xác nhận"
            value={stats.pendingPayments}
            subtitle="Giao dịch mới"
            icon={CreditCard}
            color="amber"
          />
          <StatsCard
            title="Doanh thu tháng này"
            value={formatCurrency(stats.confirmedRevenue)}
            icon={TrendingUp}
            color="green"
          />
          <StatsCard
            title="Công nợ chưa trả"
            value={formatCurrency(stats.unpaidDebtAmount)}
            subtitle={`${stats.unpaidDebtCount} khoản nợ`}
            icon={ClipboardList}
            color="red"
          />
          <StatsCard
            title="Yêu cầu hoàn tiền"
            value={stats.pendingRefunds}
            icon={RotateCcw}
            color="purple"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Payments */}
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Giao dịch gần đây</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/accountant/payments">
                  Xem tất cả <ArrowRight className="h-3 w-3 ml-1" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {recentPayments.length === 0 ? (
                <p className="text-sm text-center text-[var(--muted-foreground)] py-4">Không có giao dịch</p>
              ) : (
                <div className="space-y-3">
                  {recentPayments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium">{payment.student.user.name}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {formatCurrency(payment.amount)} · {payment.contract.room.code}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {formatDateTime(payment.createdAt)}
                        </span>
                        <Badge
                          variant={
                            payment.status === "CONFIRMED" ? "success" :
                            payment.status === "REJECTED" ? "destructive" : "warning"
                          }
                        >
                          {PAYMENT_STATUS_LABELS[payment.status]}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Debts */}
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Công nợ sắp đến hạn</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/accountant/debts">
                  Xem tất cả <ArrowRight className="h-3 w-3 ml-1" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {topDebts.length === 0 ? (
                <p className="text-sm text-center text-[var(--muted-foreground)] py-4">Không có công nợ</p>
              ) : (
                <div className="space-y-3">
                  {topDebts.map((debt) => (
                    <div key={debt.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium">{debt.student.user.name}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Hạn: {debt.dueDate.toLocaleDateString("vi-VN")}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-red-600">{formatCurrency(debt.amount)}</p>
                        <Badge variant="warning">{DEBT_STATUS_LABELS[debt.status]}</Badge>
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

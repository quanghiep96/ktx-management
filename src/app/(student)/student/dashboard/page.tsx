import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BedDouble,
  FileText,
  CreditCard,
  Bell,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import {
  formatCurrency,
  formatDate,
  CONTRACT_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  DEBT_STATUS_LABELS,
} from "@/lib/utils";

async function getStudentDashboardData(userId: string) {
  const profile = await db.studentProfile.findUnique({
    where: { userId },
    include: {
      contracts: {
        where: { status: "ACTIVE" },
        include: { room: { include: { building: true } } },
        take: 1,
        orderBy: { createdAt: "desc" },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 3,
      },
      debts: {
        where: { status: "UNPAID" },
        orderBy: { dueDate: "asc" },
        take: 3,
      },
      violations: {
        orderBy: { occurredAt: "desc" },
        take: 3,
      },
      registrations: {
        orderBy: { submittedAt: "desc" },
        take: 1,
        include: { room: { include: { building: true } }, semester: true },
      },
    },
  });

  const unreadNotifications = await db.notification.count({
    where: { recipientId: userId, readAt: null },
  });

  return { profile, unreadNotifications };
}

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  const { profile, unreadNotifications } = await getStudentDashboardData(user!.id);

  const activeContract = profile?.contracts?.[0];
  const latestRegistration = profile?.registrations?.[0];

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        notificationCount={unreadNotifications}
        breadcrumbs={[{ label: "Tổng quan" }]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <PageHeader
          title={`Xin chào, ${user?.name?.split(" ").slice(-1)[0] ?? "bạn"}!`}
          description="Đây là tổng quan tài khoản sinh viên của bạn."
        />

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Link href="/student/contracts">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <BedDouble className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-[var(--muted-foreground)]">Phòng hiện tại</p>
                    <p className="font-semibold text-sm">
                      {activeContract ? activeContract.room.code : "Chưa có"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/student/contracts">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs text-[var(--muted-foreground)]">Hợp đồng</p>
                    <p className="font-semibold text-sm">
                      {activeContract ? CONTRACT_STATUS_LABELS[activeContract.status] : "Chưa có"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/student/payments">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs text-[var(--muted-foreground)]">Công nợ</p>
                    <p className="font-semibold text-sm">
                      {profile?.debts?.length ?? 0} khoản
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/student/notifications">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center relative">
                    <Bell className="h-5 w-5 text-purple-600" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                        {unreadNotifications}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-[var(--muted-foreground)]">Thông báo</p>
                    <p className="font-semibold text-sm">{unreadNotifications} chưa đọc</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Contract */}
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Hợp đồng thuê phòng</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/student/contracts">
                  Xem chi tiết <ArrowRight className="h-3 w-3 ml-1" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {activeContract ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Phòng</span>
                    <span className="text-sm font-medium">{activeContract.room.code} - {activeContract.room.building.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Tiền thuê</span>
                    <span className="text-sm font-medium">{formatCurrency(activeContract.monthlyRent)}/tháng</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Hết hạn</span>
                    <span className="text-sm font-medium">{formatDate(activeContract.endDate)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Trạng thái</span>
                    <Badge variant="success">{CONTRACT_STATUS_LABELS[activeContract.status]}</Badge>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center">
                  <BedDouble className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm text-[var(--muted-foreground)]">Bạn chưa có hợp đồng thuê phòng</p>
                  <Button asChild size="sm" className="mt-3">
                    <Link href="/student/rooms">Xem phòng trống</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Payments */}
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Thanh toán gần đây</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/student/payments">
                  Xem tất cả <ArrowRight className="h-3 w-3 ml-1" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {profile?.payments?.length === 0 ? (
                <div className="py-6 text-center">
                  <CreditCard className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm text-[var(--muted-foreground)]">Chưa có giao dịch nào</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {profile?.payments?.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between py-1 border-b border-[var(--border)] last:border-0">
                      <div>
                        <p className="text-sm font-medium">{formatCurrency(payment.amount)}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">{formatDate(payment.createdAt)}</p>
                      </div>
                      <Badge
                        variant={
                          payment.status === "CONFIRMED" ? "success" :
                          payment.status === "REJECTED" ? "destructive" : "warning"
                        }
                      >
                        {PAYMENT_STATUS_LABELS[payment.status]}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Debts */}
          {(profile?.debts?.length ?? 0) > 0 && (
            <Card className="border-amber-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                  Công nợ cần thanh toán
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {profile?.debts?.map((debt) => (
                    <div key={debt.id} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-red-600">{formatCurrency(debt.amount)}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">Hạn: {formatDate(debt.dueDate)}</p>
                      </div>
                      <Badge variant="warning">{DEBT_STATUS_LABELS[debt.status]}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Latest Registration */}
          {latestRegistration && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Đơn đăng ký phòng</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Phòng</span>
                    <span className="text-sm font-medium">{latestRegistration.room.code}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Học kỳ</span>
                    <span className="text-sm font-medium">{latestRegistration.semester.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Trạng thái</span>
                    <Badge
                      variant={
                        latestRegistration.status === "APPROVED" ? "success" :
                        latestRegistration.status === "REJECTED" ? "destructive" : "warning"
                      }
                    >
                      {latestRegistration.status === "APPROVED" ? "Đã duyệt" :
                       latestRegistration.status === "REJECTED" ? "Từ chối" : "Chờ duyệt"}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

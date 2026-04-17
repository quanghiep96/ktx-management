import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Bell, CheckCircle2, AlertTriangle, CreditCard, FileText, Info } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

const TYPE_CONFIG: Record<string, { icon: typeof Bell; color: string; label: string }> = {
  REGISTRATION_RESULT: { icon: FileText, color: "text-blue-600 bg-blue-100", label: "Kết quả đăng ký" },
  PAYMENT_REMINDER: { icon: CreditCard, color: "text-amber-600 bg-amber-100", label: "Nhắc nhở TT" },
  CONTRACT_EXPIRATION: { icon: AlertTriangle, color: "text-orange-600 bg-orange-100", label: "Hết hạn HĐ" },
  VIOLATION_ALERT: { icon: AlertTriangle, color: "text-red-600 bg-red-100", label: "Vi phạm" },
  GENERAL: { icon: Info, color: "text-slate-600 bg-slate-100", label: "Thông báo" },
};

export default async function StudentNotificationsPage() {
  const user = await getCurrentUser();

  const notifications = await db.notification.findMany({
    where: { recipientId: user!.id },
    orderBy: { createdAt: "desc" },
  });

  // Mark all as read
  await db.notification.updateMany({
    where: { recipientId: user!.id, readAt: null },
    data: { readAt: new Date() },
  });

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Thông báo" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Thông báo</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">{notifications.length} thông báo</p>
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Chưa có thông báo nào"
            description="Các thông báo về đơn đăng ký, thanh toán và hợp đồng sẽ xuất hiện ở đây"
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => {
              const config = TYPE_CONFIG[n.type] ?? TYPE_CONFIG.GENERAL;
              const Icon = config.icon;
              const isUnread = !n.readAt;

              return (
                <Card key={n.id} className={isUnread ? "border-blue-200 bg-blue-50/50" : ""}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${config.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-sm">{n.title}</p>
                          {isUnread && (
                            <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                          )}
                          <Badge variant="secondary" className="text-xs shrink-0">{config.label}</Badge>
                        </div>
                        <p className="text-sm text-[var(--muted-foreground)]">{n.content}</p>
                        <p className="text-xs text-[var(--muted-foreground)] mt-1">{formatDateTime(n.createdAt)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function AuditLogsPage() {
  const user = await getCurrentUser();

  const logs = await db.auditLog.findMany({
    include: { actor: { select: { name: true, email: true, role: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const ACTION_COLOR: Record<string, string> = {
    APPROVE_REGISTRATION: "text-green-700 bg-green-100",
    REJECT_REGISTRATION: "text-red-700 bg-red-100",
    CONFIRM_PAYMENT: "text-blue-700 bg-blue-100",
    CREATE_VIOLATION: "text-orange-700 bg-orange-100",
    SEED_DATABASE: "text-slate-700 bg-slate-100",
  };

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin/dashboard" },
          { label: "Nhật ký hệ thống" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <PageHeader
          title="Nhật ký hoạt động"
          description={`${logs.length} bản ghi gần nhất`}
        />

        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${ACTION_COLOR[log.action] ?? "text-slate-700 bg-slate-100"}`}>
                      {log.action}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{log.actor.name ?? log.actor.email}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {log.entityType}{log.entityId ? ` · ${log.entityId.slice(0, 8)}...` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant="secondary" className="text-xs mb-1">{log.actor.role}</Badge>
                    <p className="text-xs text-[var(--muted-foreground)]">{formatDateTime(log.createdAt)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

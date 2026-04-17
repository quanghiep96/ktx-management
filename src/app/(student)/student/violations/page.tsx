import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { AlertTriangle } from "lucide-react";
import { VIOLATION_LEVEL_LABELS, formatDate } from "@/lib/utils";

export default async function StudentViolationsPage() {
  const user = await getCurrentUser();
  const profile = await db.studentProfile.findUnique({ where: { userId: user!.id } });

  const violations = profile
    ? await db.violation.findMany({
        where: { studentId: profile.id },
        include: { disciplinaryAction: true },
        orderBy: { occurredAt: "desc" },
      })
    : [];

  const ACTION_LABELS: Record<string, string> = {
    WRITTEN_WARNING: "Cảnh cáo bằng văn bản",
    FINE: "Phạt tiền",
    SUSPENSION: "Đình chỉ",
    EXPULSION: "Đuổi khỏi KTX",
    BAN_RE_REGISTRATION: "Cấm đăng ký lại",
  };

  const LEVEL_VARIANT: Record<string, "warning" | "destructive" | "secondary" | "info"> = {
    WARNING: "warning", MINOR: "info", MAJOR: "destructive", SEVERE: "destructive",
  };

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Lịch sử vi phạm" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Lịch sử vi phạm</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">{violations.length} vi phạm được ghi nhận</p>
        </div>

        {violations.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="Không có vi phạm nào"
            description="Bạn chưa có vi phạm nào. Hãy tuân thủ nội quy ký túc xá!"
          />
        ) : (
          <div className="space-y-4">
            {violations.map((v) => (
              <Card key={v.id} className="border-red-100">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 rounded-lg bg-red-100 flex items-center justify-center shrink-0">
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium">{v.category}</p>
                          <Badge variant={LEVEL_VARIANT[v.level] ?? "secondary"}>
                            {VIOLATION_LEVEL_LABELS[v.level]}
                          </Badge>
                        </div>
                        <p className="text-sm text-[var(--muted-foreground)]">{v.description}</p>
                        <p className="text-xs text-[var(--muted-foreground)] mt-1">Ngày vi phạm: {formatDate(v.occurredAt)}</p>
                        {v.disciplinaryAction && (
                          <div className="mt-2 rounded bg-red-50 border border-red-100 p-2">
                            <p className="text-xs font-medium text-red-700">
                              Biện pháp: {ACTION_LABELS[v.disciplinaryAction.actionType]}
                            </p>
                            {v.disciplinaryAction.blockReRegistration && (
                              <p className="text-xs text-red-600 mt-0.5">⚠️ Bạn đang bị cấm đăng ký phòng</p>
                            )}
                          </div>
                        )}
                      </div>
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

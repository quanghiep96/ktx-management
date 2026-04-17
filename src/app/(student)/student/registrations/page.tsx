import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ClipboardList, BedDouble } from "lucide-react";
import { REGISTRATION_STATUS_LABELS, formatDateTime } from "@/lib/utils";
import Link from "next/link";

export default async function StudentRegistrationsPage() {
  const user = await getCurrentUser();
  const profile = await db.studentProfile.findUnique({ where: { userId: user!.id } });

  const registrations = profile
    ? await db.roomRegistration.findMany({
        where: { studentId: profile.id },
        include: {
          room: { include: { building: true } },
          semester: true,
        },
        orderBy: { submittedAt: "desc" },
      })
    : [];

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Đơn đăng ký phòng" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--foreground)]">Đơn đăng ký phòng</h1>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Lịch sử các đơn đăng ký phòng của bạn</p>
          </div>
          <Button asChild>
            <Link href="/student/rooms">Đăng ký phòng mới</Link>
          </Button>
        </div>

        {registrations.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Chưa có đơn đăng ký"
            description="Bạn chưa có đơn đăng ký phòng nào. Hãy tìm và đăng ký phòng trong đợt đăng ký hiện tại."
            action={{ label: "Xem phòng trống", href: "/student/rooms" }}
          />
        ) : (
          <div className="space-y-4">
            {registrations.map((reg) => (
              <Card key={reg.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BedDouble className="h-5 w-5 text-[var(--primary)]" />
                      Phòng {reg.room.code} - {reg.room.building.name}
                    </CardTitle>
                    <Badge
                      variant={
                        reg.status === "APPROVED" ? "success" :
                        reg.status === "REJECTED" ? "destructive" :
                        reg.status === "CANCELLED" ? "secondary" : "warning"
                      }
                    >
                      {REGISTRATION_STATUS_LABELS[reg.status]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-[var(--muted-foreground)]">Học kỳ</p>
                      <p className="font-medium mt-0.5">{reg.semester.name}</p>
                    </div>
                    <div>
                      <p className="text-[var(--muted-foreground)]">Ngày nộp</p>
                      <p className="font-medium mt-0.5">{formatDateTime(reg.submittedAt)}</p>
                    </div>
                    {reg.approvedAt && (
                      <div>
                        <p className="text-[var(--muted-foreground)]">Ngày duyệt</p>
                        <p className="font-medium mt-0.5">{formatDateTime(reg.approvedAt)}</p>
                      </div>
                    )}
                  </div>
                  {reg.rejectionReason && (
                    <div className="mt-3 rounded-lg bg-red-50 border border-red-100 p-3">
                      <p className="text-xs font-medium text-red-700">Lý do từ chối:</p>
                      <p className="text-sm text-red-600 mt-0.5">{reg.rejectionReason}</p>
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

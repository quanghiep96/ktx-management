import { db } from "@/lib/db";
import { Topbar } from "@/components/shared/topbar";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Phone, BookOpen, MapPin, AlertTriangle, Edit } from "lucide-react";
import { GENDER_LABELS, formatDate, getInitials, USER_STATUS_LABELS } from "@/lib/utils";
import Link from "next/link";

export default async function StudentProfilePage() {
  const user = await getCurrentUser();

  const fullUser = await db.user.findUnique({
    where: { id: user!.id },
    include: {
      studentProfile: { include: { priorityGroup: true } },
    },
  });

  const profile = fullUser?.studentProfile;

  return (
    <div className="flex flex-col h-full">
      <Topbar
        user={user!}
        breadcrumbs={[
          { label: "Tổng quan", href: "/student/dashboard" },
          { label: "Hồ sơ cá nhân" },
        ]}
      />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Profile Header */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-5 justify-between">
                <div className="flex items-center gap-5">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={fullUser?.image ?? undefined} />
                    <AvatarFallback className="text-2xl">{getInitials(fullUser?.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h2 className="text-xl font-bold">{fullUser?.name}</h2>
                    <p className="text-[var(--muted-foreground)] text-sm">{fullUser?.email}</p>
                    {profile && (
                      <p className="text-sm font-mono text-[var(--primary)] mt-1">Mã SV: {profile.studentCode}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant={fullUser?.status === "ACTIVE" ? "success" : "destructive"}>
                        {USER_STATUS_LABELS[fullUser?.status ?? "ACTIVE"]}
                      </Badge>
                      {profile?.priorityGroup && (
                        <Badge variant="info">{profile.priorityGroup.name}</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm" className="gap-1.5 shrink-0">
                  <Link href="/student/profile/edit">
                    <Edit className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {profile ? (
            <>
              {/* Personal Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4 text-[var(--primary)]" />
                    Thông tin cá nhân
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {[
                      ["Giới tính", GENDER_LABELS[profile.gender] ?? profile.gender],
                      ["Ngày sinh", formatDate(profile.dateOfBirth)],
                      ["Số điện thoại", profile.phone ?? "—"],
                      ["Liên hệ khẩn cấp", profile.emergencyContact ?? "—"],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-[var(--muted-foreground)]">{label}</p>
                        <p className="font-medium mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Academic Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[var(--primary)]" />
                    Thông tin học tập
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {[
                      ["Khoa/Viện", profile.faculty],
                      ["Lớp", profile.className],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-[var(--muted-foreground)]">{label}</p>
                        <p className="font-medium mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Address */}
              {profile.address && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[var(--primary)]" />
                      Địa chỉ
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{profile.address}</p>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-6 flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <p className="text-sm text-amber-800">Hồ sơ sinh viên chưa được hoàn thiện.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Eye } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { REGISTRATION_STATUS_LABELS, formatDateTime, formatCurrency, getInitials } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface RegRow {
  id: string;
  status: string;
  submittedAt: string;
  approvedAt: string | null;
  rejectionReason: string | null;
  note: string | null;
  student: {
    studentCode: string;
    faculty: string;
    user: { name: string | null; email: string | null; image: string | null };
  };
  room: {
    code: string;
    floor: number;
    capacity: number;
    occupancy: number;
    monthlyPrice: number;
    building: { name: string };
  };
  semester: { name: string };
}

interface RegistrationsClientProps {
  registrations: RegRow[];
}

export function RegistrationsClient({ registrations }: RegistrationsClientProps) {
  const router = useRouter();
  const [viewTarget, setViewTarget] = useState<RegRow | null>(null);
  const [rejectDialog, setRejectDialog] = useState<RegRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleApprove = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/registrations/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      toast.success("Đã duyệt đơn đăng ký!");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectDialog) return;
    if (!rejectReason.trim()) {
      toast.error("Vui lòng nhập lý do từ chối");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/registrations/${rejectDialog.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rejectionReason: rejectReason }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      toast.success("Đã từ chối đơn đăng ký");
      setRejectDialog(null);
      setRejectReason("");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const columns: ColumnDef<RegRow>[] = [
    {
      id: "student",
      header: "Sinh viên",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={row.original.student.user.image ?? undefined} />
            <AvatarFallback className="text-xs">{getInitials(row.original.student.user.name)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">{row.original.student.user.name}</p>
            <p className="text-xs text-[var(--muted-foreground)]">{row.original.student.studentCode}</p>
          </div>
        </div>
      ),
    },
    {
      id: "room",
      header: "Phòng đăng ký",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.room.code}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{row.original.room.building.name} - T{row.original.room.floor}</p>
        </div>
      ),
    },
    {
      id: "price",
      header: "Tiền thuê",
      cell: ({ row }) => (
        <span className="font-medium">{formatCurrency(row.original.room.monthlyPrice)}/tháng</span>
      ),
    },
    {
      id: "semester",
      header: "Học kỳ",
      cell: ({ row }) => <span className="text-sm">{row.original.semester.name}</span>,
    },
    {
      id: "submittedAt",
      header: "Ngày đăng ký",
      cell: ({ row }) => (
        <span className="text-sm text-[var(--muted-foreground)]">{formatDateTime(row.original.submittedAt)}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "APPROVED" ? "success" :
            row.original.status === "REJECTED" ? "destructive" :
            row.original.status === "CANCELLED" ? "secondary" : "warning"
          }
        >
          {REGISTRATION_STATUS_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setViewTarget(row.original)}>
            <Eye className="h-3.5 w-3.5" />
          </Button>
          {row.original.status === "PENDING" && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-green-600 hover:bg-green-50"
                onClick={() => handleApprove(row.original.id)}
                disabled={isLoading}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-500 hover:bg-red-50"
                onClick={() => { setRejectDialog(row.original); setRejectReason(""); }}
              >
                <XCircle className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const pendingCount = registrations.filter((r) => r.status === "PENDING").length;

  return (
    <>
      <PageHeader
        title="Duyệt đơn đăng ký phòng"
        description={`${pendingCount} đơn chờ duyệt · ${registrations.length} tổng cộng`}
      />

      <DataTable
        columns={columns}
        data={registrations}
        emptyTitle="Chưa có đơn đăng ký"
      />

      {/* View Dialog */}
      {viewTarget && (
        <Dialog open={!!viewTarget} onOpenChange={() => setViewTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Chi tiết đơn đăng ký</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Sinh viên</span>
                <span className="font-medium">{viewTarget.student.user.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Mã sinh viên</span>
                <span className="font-mono">{viewTarget.student.studentCode}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Khoa</span>
                <span>{viewTarget.student.faculty}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Phòng</span>
                <span className="font-medium">{viewTarget.room.code} - {viewTarget.room.building.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Học kỳ</span>
                <span>{viewTarget.semester.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Tiền thuê</span>
                <span className="font-medium">{formatCurrency(viewTarget.room.monthlyPrice)}/tháng</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Ngày nộp đơn</span>
                <span>{formatDateTime(viewTarget.submittedAt)}</span>
              </div>
              <div className="flex justify-between text-sm items-center">
                <span className="text-[var(--muted-foreground)]">Trạng thái</span>
                <Badge
                  variant={
                    viewTarget.status === "APPROVED" ? "success" :
                    viewTarget.status === "REJECTED" ? "destructive" : "warning"
                  }
                >
                  {REGISTRATION_STATUS_LABELS[viewTarget.status]}
                </Badge>
              </div>
              {viewTarget.rejectionReason && (
                <div className="rounded-lg bg-red-50 border border-red-100 p-3">
                  <p className="text-xs font-medium text-red-700 mb-1">Lý do từ chối:</p>
                  <p className="text-sm text-red-600">{viewTarget.rejectionReason}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              {viewTarget.status === "PENDING" && (
                <>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => { setRejectDialog(viewTarget); setViewTarget(null); }}
                  >
                    Từ chối
                  </Button>
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => { handleApprove(viewTarget.id); setViewTarget(null); }}
                  >
                    Duyệt đơn
                  </Button>
                </>
              )}
              <Button variant="outline" onClick={() => setViewTarget(null)}>Đóng</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Reject Dialog */}
      <Dialog open={!!rejectDialog} onOpenChange={() => setRejectDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Từ chối đơn đăng ký</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-[var(--muted-foreground)]">
              Vui lòng nhập lý do từ chối đơn đăng ký của <strong>{rejectDialog?.student.user.name}</strong>:
            </p>
            <div className="space-y-1.5">
              <Label>Lý do từ chối *</Label>
              <Textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                placeholder="Ví dụ: Phòng đã đầy, sinh viên không đủ điều kiện..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialog(null)}>Hủy</Button>
            <Button variant="destructive" onClick={handleReject} disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : "Xác nhận từ chối"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

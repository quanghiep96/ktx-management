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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_STATUS_LABELS, PAYMENT_METHOD_LABELS, formatCurrency, formatDateTime } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface PaymentRow {
  id: string;
  amount: number;
  method: string;
  status: string;
  proofImageUrl: string | null;
  note: string | null;
  paidAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
  student: { user: { name: string | null; email: string | null } };
  contract: { room: { code: string; building: { name: string } } };
  confirmedBy: { name: string | null } | null;
}

interface PaymentsAdminClientProps {
  payments: PaymentRow[];
}

export function PaymentsAdminClient({ payments }: PaymentsAdminClientProps) {
  const router = useRouter();
  const [viewTarget, setViewTarget] = useState<PaymentRow | null>(null);
  const [rejectDialog, setRejectDialog] = useState<PaymentRow | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/payments/${id}/confirm`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã xác nhận thanh toán!");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectDialog) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/payments/${rejectDialog.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: rejectNote }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã từ chối thanh toán");
      setRejectDialog(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const columns: ColumnDef<PaymentRow>[] = [
    {
      id: "student",
      header: "Sinh viên",
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium">{row.original.student.user.name}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{row.original.student.user.email}</p>
        </div>
      ),
    },
    {
      id: "room",
      header: "Phòng",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.contract.room.code} - {row.original.contract.room.building.name}</span>
      ),
    },
    {
      id: "amount",
      header: "Số tiền",
      cell: ({ row }) => (
        <span className="font-semibold">{formatCurrency(row.original.amount)}</span>
      ),
    },
    {
      id: "method",
      header: "Phương thức",
      cell: ({ row }) => (
        <Badge variant="secondary">{PAYMENT_METHOD_LABELS[row.original.method]}</Badge>
      ),
    },
    {
      id: "date",
      header: "Ngày gửi",
      cell: ({ row }) => (
        <span className="text-sm text-[var(--muted-foreground)]">{formatDateTime(row.original.createdAt)}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "CONFIRMED" ? "success" :
            row.original.status === "REJECTED" ? "destructive" : "warning"
          }
        >
          {PAYMENT_STATUS_LABELS[row.original.status]}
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
                variant="ghost" size="icon" className="h-7 w-7 text-green-600 hover:bg-green-50"
                onClick={() => handleConfirm(row.original.id)} disabled={isLoading}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:bg-red-50"
                onClick={() => { setRejectDialog(row.original); setRejectNote(""); }}
              >
                <XCircle className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const pendingCount = payments.filter(p => p.status === "PENDING").length;

  return (
    <>
      <PageHeader
        title="Quản lý thanh toán"
        description={`${pendingCount} giao dịch chờ xác nhận · ${payments.length} tổng cộng`}
      />
      <DataTable columns={columns} data={payments} emptyTitle="Chưa có giao dịch nào" />

      {/* View Dialog */}
      {viewTarget && (
        <Dialog open={!!viewTarget} onOpenChange={() => setViewTarget(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Chi tiết thanh toán</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              {[
                ["Sinh viên", viewTarget.student.user.name],
                ["Phòng", `${viewTarget.contract.room.code} - ${viewTarget.contract.room.building.name}`],
                ["Số tiền", formatCurrency(viewTarget.amount)],
                ["Phương thức", PAYMENT_METHOD_LABELS[viewTarget.method]],
                ["Ngày gửi", formatDateTime(viewTarget.createdAt)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-[var(--muted-foreground)]">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
              {viewTarget.proofImageUrl && (
                <div>
                  <p className="text-sm text-[var(--muted-foreground)] mb-1">Minh chứng:</p>
                  <img src={viewTarget.proofImageUrl} alt="proof" className="rounded-lg max-h-48 object-cover" />
                </div>
              )}
              {viewTarget.note && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium mb-1">Ghi chú:</p>
                  <p className="text-sm">{viewTarget.note}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              {viewTarget.status === "PENDING" && (
                <>
                  <Button variant="destructive" size="sm" onClick={() => { setRejectDialog(viewTarget); setViewTarget(null); }}>Từ chối</Button>
                  <Button size="sm" onClick={() => { handleConfirm(viewTarget.id); setViewTarget(null); }}>Xác nhận</Button>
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
          <DialogHeader><DialogTitle>Từ chối thanh toán</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Lý do từ chối</Label>
              <Textarea value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} rows={3} placeholder="Nhập lý do..." />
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

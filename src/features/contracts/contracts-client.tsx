"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Eye, RefreshCw, XCircle, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CONTRACT_STATUS_LABELS,
  EXTENSION_REQUEST_STATUS_LABELS,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface ContractRow {
  id: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  status: string;
  note: string | null;
  student: {
    id: string;
    studentCode: string;
    user: { name: string | null; email: string | null };
  };
  room: { id: string; code: string; building: { name: string } };
  extensions: ExtensionRow[];
}

interface ExtensionRow {
  id: string;
  requestedEndDate: string;
  reason: string | null;
  status: string;
  reviewNote: string | null;
  createdAt: string;
  contract: {
    student: { user: { name: string | null } };
    room: { code: string; building: { name: string } };
  };
}

interface StudentOption {
  id: string;
  studentCode: string;
  user: { name: string | null };
}

interface RoomOption {
  id: string;
  code: string;
  monthlyPrice: number;
  building: { name: string };
}

interface ContractsClientProps {
  contracts: ContractRow[];
  extensionRequests: ExtensionRow[];
  students: StudentOption[];
  rooms: RoomOption[];
}

type ActiveTab = "contracts" | "extensions";

export function ContractsClient({
  contracts,
  extensionRequests,
  students,
  rooms,
}: ContractsClientProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("contracts");

  // View dialog
  const [viewTarget, setViewTarget] = useState<ContractRow | null>(null);

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    studentId: "",
    roomId: "",
    startDate: "",
    endDate: "",
    monthlyRent: "",
    note: "",
  });

  // Extend dialog
  const [extendTarget, setExtendTarget] = useState<ContractRow | null>(null);
  const [newEndDate, setNewEndDate] = useState("");
  const [extendNote, setExtendNote] = useState("");

  // Cancel dialog
  const [cancelTarget, setCancelTarget] = useState<ContractRow | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  // Extension review dialogs
  const [rejectExtTarget, setRejectExtTarget] = useState<ExtensionRow | null>(null);
  const [rejectExtNote, setRejectExtNote] = useState("");

  const handleCreate = async () => {
    if (!createForm.studentId || !createForm.roomId || !createForm.startDate || !createForm.endDate) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...createForm,
          monthlyRent: Number(createForm.monthlyRent),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã tạo hợp đồng thành công");
      setCreateOpen(false);
      setCreateForm({ studentId: "", roomId: "", startDate: "", endDate: "", monthlyRent: "", note: "" });
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTerminate = async (id: string) => {
    if (!confirm("Bạn có chắc muốn chấm dứt hợp đồng này?")) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/contracts/${id}/terminate`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã chấm dứt hợp đồng");
      setViewTarget(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtend = async () => {
    if (!extendTarget || !newEndDate) {
      toast.error("Vui lòng chọn ngày gia hạn");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/contracts/${extendTarget.id}/extend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEndDate, note: extendNote }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã gia hạn hợp đồng");
      setExtendTarget(null);
      setNewEndDate("");
      setExtendNote("");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/contracts/${cancelTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã huỷ hợp đồng");
      setCancelTarget(null);
      setCancelReason("");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveExt = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/contracts/extension-requests/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã duyệt yêu cầu gia hạn");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRejectExt = async () => {
    if (!rejectExtTarget) return;
    if (!rejectExtNote.trim()) {
      toast.error("Vui lòng nhập lý do từ chối");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/contracts/extension-requests/${rejectExtTarget.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNote: rejectExtNote }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã từ chối yêu cầu gia hạn");
      setRejectExtTarget(null);
      setRejectExtNote("");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const activeCount = contracts.filter((c) => c.status === "ACTIVE").length;
  const pendingExtCount = extensionRequests.filter((e) => e.status === "PENDING").length;

  const contractColumns: ColumnDef<ContractRow>[] = [
    {
      id: "student",
      header: "Sinh viên",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.student.user.name}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{row.original.student.user.email}</p>
        </div>
      ),
    },
    {
      id: "room",
      header: "Phòng",
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.room.code} - {row.original.room.building.name}
        </span>
      ),
    },
    { id: "startDate", header: "Bắt đầu", cell: ({ row }) => formatDate(row.original.startDate) },
    { id: "endDate", header: "Kết thúc", cell: ({ row }) => formatDate(row.original.endDate) },
    {
      id: "rent",
      header: "Tiền thuê/tháng",
      cell: ({ row }) => <span className="font-medium">{formatCurrency(row.original.monthlyRent)}</span>,
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "ACTIVE"
              ? "success"
              : row.original.status === "EXPIRED"
              ? "secondary"
              : "destructive"
          }
        >
          {CONTRACT_STATUS_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewTarget(row.original)}
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
          {row.original.status === "ACTIVE" && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-blue-600 hover:bg-blue-50"
                title="Gia hạn"
                onClick={() => { setExtendTarget(row.original); setNewEndDate(""); setExtendNote(""); }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-amber-500 hover:bg-amber-50"
                title="Huỷ hợp đồng"
                onClick={() => { setCancelTarget(row.original); setCancelReason(""); }}
              >
                <XCircle className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const extensionColumns: ColumnDef<ExtensionRow>[] = [
    {
      id: "student",
      header: "Sinh viên",
      cell: ({ row }) => <span className="font-medium">{row.original.contract.student.user.name}</span>,
    },
    {
      id: "room",
      header: "Phòng",
      cell: ({ row }) => (
        <span>{row.original.contract.room.code} - {row.original.contract.room.building.name}</span>
      ),
    },
    {
      id: "requestedEnd",
      header: "Ngày gia hạn đến",
      cell: ({ row }) => <span className="font-medium">{formatDate(row.original.requestedEndDate)}</span>,
    },
    {
      id: "reason",
      header: "Lý do",
      cell: ({ row }) => (
        <span className="text-sm text-[var(--muted-foreground)]">{row.original.reason ?? "—"}</span>
      ),
    },
    {
      id: "submittedAt",
      header: "Ngày yêu cầu",
      cell: ({ row }) => formatDateTime(row.original.createdAt),
    },
    {
      id: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "APPROVED"
              ? "success"
              : row.original.status === "REJECTED"
              ? "destructive"
              : "warning"
          }
        >
          {EXTENSION_REQUEST_STATUS_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) =>
        row.original.status === "PENDING" ? (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-green-600 hover:bg-green-50"
              onClick={() => handleApproveExt(row.original.id)}
              disabled={isLoading}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-red-500 hover:bg-red-50"
              onClick={() => { setRejectExtTarget(row.original); setRejectExtNote(""); }}
            >
              <XCircle className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý hợp đồng thuê phòng"
        description={`${activeCount} đang hiệu lực · ${contracts.length} tổng cộng`}
        actions={
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Tạo hợp đồng
          </Button>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit mb-4">
        <button
          onClick={() => setActiveTab("contracts")}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeTab === "contracts"
              ? "bg-white shadow-sm text-[var(--foreground)]"
              : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          Hợp đồng ({contracts.length})
        </button>
        <button
          onClick={() => setActiveTab("extensions")}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors relative ${
            activeTab === "extensions"
              ? "bg-white shadow-sm text-[var(--foreground)]"
              : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          Yêu cầu gia hạn
          {pendingExtCount > 0 && (
            <span className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
              {pendingExtCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === "contracts" ? (
        <DataTable columns={contractColumns} data={contracts} emptyTitle="Chưa có hợp đồng nào" />
      ) : (
        <DataTable
          columns={extensionColumns}
          data={extensionRequests}
          emptyTitle="Chưa có yêu cầu gia hạn"
          emptyDescription="Sinh viên có thể gửi yêu cầu gia hạn từ trang hợp đồng của họ"
        />
      )}

      {/* View/Detail Dialog */}
      {viewTarget && (
        <Dialog open={!!viewTarget} onOpenChange={() => setViewTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Chi tiết hợp đồng</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              {[
                ["Sinh viên", viewTarget.student.user.name],
                ["Email", viewTarget.student.user.email],
                ["Phòng", `${viewTarget.room.code} - ${viewTarget.room.building.name}`],
                ["Ngày bắt đầu", formatDate(viewTarget.startDate)],
                ["Ngày kết thúc", formatDate(viewTarget.endDate)],
                ["Tiền thuê/tháng", formatCurrency(viewTarget.monthlyRent)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-[var(--muted-foreground)]">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm items-center">
                <span className="text-[var(--muted-foreground)]">Trạng thái</span>
                <Badge
                  variant={
                    viewTarget.status === "ACTIVE"
                      ? "success"
                      : viewTarget.status === "EXPIRED"
                      ? "secondary"
                      : "destructive"
                  }
                >
                  {CONTRACT_STATUS_LABELS[viewTarget.status]}
                </Badge>
              </div>
              {viewTarget.note && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-700 mb-1">Ghi chú:</p>
                  <p className="text-sm">{viewTarget.note}</p>
                </div>
              )}
              {viewTarget.extensions.length > 0 && (
                <div className="rounded-lg bg-blue-50 p-3">
                  <p className="text-xs font-medium text-blue-700 mb-2">Lịch sử gia hạn:</p>
                  {viewTarget.extensions.map((ext) => (
                    <div key={ext.id} className="text-xs text-blue-600 flex justify-between">
                      <span>→ {formatDate(ext.requestedEndDate)}</span>
                      <Badge
                        variant={ext.status === "APPROVED" ? "success" : ext.status === "REJECTED" ? "destructive" : "warning"}
                        className="text-xs h-4"
                      >
                        {EXTENSION_REQUEST_STATUS_LABELS[ext.status]}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <DialogFooter>
              {viewTarget.status === "ACTIVE" && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-blue-600 border-blue-200"
                    onClick={() => { setExtendTarget(viewTarget); setViewTarget(null); setNewEndDate(""); setExtendNote(""); }}
                  >
                    Gia hạn
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-amber-600 border-amber-200"
                    onClick={() => { setCancelTarget(viewTarget); setViewTarget(null); setCancelReason(""); }}
                  >
                    Huỷ hợp đồng
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleTerminate(viewTarget.id)}
                    disabled={isLoading}
                  >
                    Chấm dứt
                  </Button>
                </>
              )}
              <Button variant="outline" onClick={() => setViewTarget(null)}>Đóng</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Contract Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tạo hợp đồng thuê phòng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Sinh viên *</Label>
              <Select
                value={createForm.studentId}
                onValueChange={(v) => {
                  setCreateForm({ ...createForm, studentId: v });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn sinh viên..." />
                </SelectTrigger>
                <SelectContent>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.user.name} ({s.studentCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Phòng *</Label>
              <Select
                value={createForm.roomId}
                onValueChange={(v) => {
                  const room = rooms.find((r) => r.id === v);
                  setCreateForm({
                    ...createForm,
                    roomId: v,
                    monthlyRent: room ? String(room.monthlyPrice) : createForm.monthlyRent,
                  });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn phòng..." />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.code} - {r.building.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Ngày bắt đầu *</Label>
                <Input
                  type="date"
                  value={createForm.startDate}
                  onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ngày kết thúc *</Label>
                <Input
                  type="date"
                  value={createForm.endDate}
                  onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Tiền thuê/tháng (VND) *</Label>
              <Input
                type="number"
                value={createForm.monthlyRent}
                onChange={(e) => setCreateForm({ ...createForm, monthlyRent: e.target.value })}
                placeholder="Nhập tiền thuê..."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Textarea
                value={createForm.note}
                onChange={(e) => setCreateForm({ ...createForm, note: e.target.value })}
                rows={2}
                placeholder="Ghi chú thêm..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Hủy</Button>
            <Button onClick={handleCreate} disabled={isLoading}>
              {isLoading ? "Đang tạo..." : "Tạo hợp đồng"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Extend Dialog */}
      <Dialog open={!!extendTarget} onOpenChange={() => setExtendTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gia hạn hợp đồng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="text-sm p-3 bg-slate-50 rounded-lg space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Sinh viên</span>
                <span className="font-medium">{extendTarget?.student.user.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Ngày kết thúc hiện tại</span>
                <span className="font-medium">{formatDate(extendTarget?.endDate ?? "")}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Ngày kết thúc mới *</Label>
              <Input
                type="date"
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                min={extendTarget?.endDate?.split("T")[0]}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Textarea
                value={extendNote}
                onChange={(e) => setExtendNote(e.target.value)}
                rows={2}
                placeholder="Lý do gia hạn..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExtendTarget(null)}>Hủy</Button>
            <Button onClick={handleExtend} disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : "Gia hạn"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={!!cancelTarget} onOpenChange={() => setCancelTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Huỷ hợp đồng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-[var(--muted-foreground)]">
              Bạn sắp huỷ hợp đồng của <strong>{cancelTarget?.student.user.name}</strong> tại phòng{" "}
              <strong>{cancelTarget?.room.code}</strong>. Trạng thái sẽ chuyển thành "Đã huỷ".
            </p>
            <div className="space-y-1.5">
              <Label>Lý do huỷ</Label>
              <Textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                placeholder="Nhập lý do huỷ hợp đồng..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>Đóng</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : "Xác nhận huỷ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Extension Dialog */}
      <Dialog open={!!rejectExtTarget} onOpenChange={() => setRejectExtTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Từ chối yêu cầu gia hạn</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-[var(--muted-foreground)]">
              Từ chối yêu cầu gia hạn của{" "}
              <strong>{rejectExtTarget?.contract.student.user.name}</strong> đến ngày{" "}
              <strong>{formatDate(rejectExtTarget?.requestedEndDate ?? "")}</strong>.
            </p>
            <div className="space-y-1.5">
              <Label>Lý do từ chối *</Label>
              <Textarea
                value={rejectExtNote}
                onChange={(e) => setRejectExtNote(e.target.value)}
                rows={3}
                placeholder="Nhập lý do từ chối..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectExtTarget(null)}>Đóng</Button>
            <Button variant="destructive" onClick={handleRejectExt} disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : "Từ chối"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

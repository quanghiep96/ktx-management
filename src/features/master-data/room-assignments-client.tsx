"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Eye, ArrowRightLeft, UserX } from "lucide-react";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDate, formatDateTime, getInitials } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface StudentOption {
  id: string;
  studentCode: string;
  user: { name: string | null; email: string | null; image: string | null };
}

interface RoomOption {
  id: string;
  code: string;
  capacity: number;
  occupancy: number;
  monthlyPrice: number;
  building: { name: string };
}

interface AssignmentRow {
  id: string;
  assignedAt: string;
  endedAt: string | null;
  isActive: boolean;
  note: string | null;
  student: {
    studentCode: string;
    user: { name: string | null; email: string | null; image: string | null };
  };
  room: { code: string; building: { name: string } };
}

interface RoomAssignmentsClientProps {
  assignments: AssignmentRow[];
  students: StudentOption[];
  availableRooms: RoomOption[];
}

export function RoomAssignmentsClient({
  assignments,
  students,
  availableRooms,
}: RoomAssignmentsClientProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  // Manual assign dialog
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    studentId: "",
    roomId: "",
    note: "",
    startDate: "",
    endDate: "",
  });

  // Transfer dialog
  const [transferTarget, setTransferTarget] = useState<AssignmentRow | null>(null);
  const [newRoomId, setNewRoomId] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [transferNewEndDate, setTransferNewEndDate] = useState("");

  // Revoke dialog
  const [revokeTarget, setRevokeTarget] = useState<AssignmentRow | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  // View dialog
  const [viewTarget, setViewTarget] = useState<AssignmentRow | null>(null);

  const handleAssign = async () => {
    if (!assignForm.studentId || !assignForm.roomId) {
      toast.error("Vui lòng chọn sinh viên và phòng");
      return;
    }
    if (!assignForm.startDate || !assignForm.endDate) {
      toast.error("Vui lòng nhập thời hạn hợp đồng");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/room-assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignForm),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã phân phòng và tạo hợp đồng tự động");
      setAssignOpen(false);
      setAssignForm({ studentId: "", roomId: "", note: "", startDate: "", endDate: "" });
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTransfer = async () => {
    if (!transferTarget || !newRoomId) {
      toast.error("Vui lòng chọn phòng mới");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/room-assignments/${transferTarget.id}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newRoomId, note: transferNote, newEndDate: transferNewEndDate || undefined }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã chuyển phòng thành công. Hợp đồng cũ đã huỷ, hợp đồng mới đã tạo.");
      setTransferTarget(null);
      setNewRoomId("");
      setTransferNote("");
      setTransferNewEndDate("");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/room-assignments/${revokeTarget.id}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: revokeReason }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã huỷ quyền thuê phòng");
      setRevokeTarget(null);
      setRevokeReason("");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const activeCount = assignments.filter((a) => a.isActive).length;

  const columns: ColumnDef<AssignmentRow>[] = [
    {
      id: "student",
      header: "Sinh viên",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={row.original.student.user.image ?? undefined} />
            <AvatarFallback className="text-xs">
              {getInitials(row.original.student.user.name)}
            </AvatarFallback>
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
      header: "Phòng",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.room.code}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{row.original.room.building.name}</p>
        </div>
      ),
    },
    {
      id: "assignedAt",
      header: "Ngày vào",
      cell: ({ row }) => formatDate(row.original.assignedAt),
    },
    {
      id: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? "success" : "secondary"}>
          {row.original.isActive ? "Đang ở" : "Đã rời"}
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
          {row.original.isActive && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-blue-600 hover:bg-blue-50"
                title="Chuyển phòng"
                onClick={() => { setTransferTarget(row.original); setNewRoomId(""); setTransferNote(""); setTransferNewEndDate(""); }}
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-500 hover:bg-red-50"
                title="Huỷ quyền thuê"
                onClick={() => { setRevokeTarget(row.original); setRevokeReason(""); }}
              >
                <UserX className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Xếp phòng & Quản lý phân phòng"
        description={`${activeCount} sinh viên đang ở · ${assignments.length} tổng lịch sử`}
        actions={
          <Button onClick={() => setAssignOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Phân phòng thủ công
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={assignments}
        emptyTitle="Chưa có phân phòng nào"
        emptyDescription="Nhấn 'Phân phòng thủ công' để gán phòng cho sinh viên"
      />

      {/* Manual Assign Dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Phân phòng thủ công</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Sinh viên *</Label>
              <Select
                value={assignForm.studentId}
                onValueChange={(v) => setAssignForm({ ...assignForm, studentId: v })}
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
                value={assignForm.roomId}
                onValueChange={(v) => setAssignForm({ ...assignForm, roomId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn phòng..." />
                </SelectTrigger>
                <SelectContent>
                  {availableRooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.code} - {r.building.name} ({r.occupancy}/{r.capacity} chỗ)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-xs text-blue-700">
              Hệ thống sẽ tự động tạo hợp đồng thuê nếu sinh viên chưa có hợp đồng hiệu lực.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Ngày bắt đầu HĐ *</Label>
                <Input
                  type="date"
                  value={assignForm.startDate}
                  onChange={(e) => setAssignForm({ ...assignForm, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ngày kết thúc HĐ *</Label>
                <Input
                  type="date"
                  value={assignForm.endDate}
                  onChange={(e) => setAssignForm({ ...assignForm, endDate: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Textarea
                value={assignForm.note}
                onChange={(e) => setAssignForm({ ...assignForm, note: e.target.value })}
                rows={2}
                placeholder="Ghi chú thêm..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)}>Hủy</Button>
            <Button onClick={handleAssign} disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : "Phân phòng"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer Dialog */}
      <Dialog open={!!transferTarget} onOpenChange={() => setTransferTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chuyển phòng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="text-sm p-3 bg-slate-50 rounded-lg space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Sinh viên</span>
                <span className="font-medium">{transferTarget?.student.user.name} ({transferTarget?.student.studentCode})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Phòng hiện tại</span>
                <span className="font-medium">{transferTarget?.room.code} - {transferTarget?.room.building.name}</span>
              </div>
            </div>

            <div className="rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-700">
              Hợp đồng cũ sẽ bị <strong>huỷ</strong> và hợp đồng mới sẽ được tạo tự động cho phòng mới.
            </div>

            <div className="space-y-1.5">
              <Label>Phòng mới *</Label>
              <Select value={newRoomId} onValueChange={setNewRoomId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn phòng mới..." />
                </SelectTrigger>
                <SelectContent>
                  {availableRooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.code} - {r.building.name} ({r.occupancy}/{r.capacity} chỗ)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Ngày kết thúc hợp đồng mới</Label>
              <Input
                type="date"
                value={transferNewEndDate}
                onChange={(e) => setTransferNewEndDate(e.target.value)}
              />
              <p className="text-xs text-[var(--muted-foreground)]">Để trống sẽ dùng ngày kết thúc của hợp đồng cũ</p>
            </div>

            <div className="space-y-1.5">
              <Label>Lý do chuyển phòng</Label>
              <Textarea
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                rows={2}
                placeholder="Lý do chuyển phòng..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferTarget(null)}>Hủy</Button>
            <Button onClick={handleTransfer} disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : "Xác nhận chuyển"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Dialog */}
      <Dialog open={!!revokeTarget} onOpenChange={() => setRevokeTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Huỷ quyền thuê phòng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-[var(--muted-foreground)]">
              Bạn sắp huỷ quyền thuê phòng của{" "}
              <strong>{revokeTarget?.student.user.name}</strong> tại phòng{" "}
              <strong>{revokeTarget?.room.code}</strong>. Hành động này sẽ kết thúc hợp đồng và phân phòng hiện tại.
            </p>
            <div className="space-y-1.5">
              <Label>Lý do huỷ</Label>
              <Textarea
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                rows={3}
                placeholder="Nhập lý do huỷ quyền thuê..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>Hủy</Button>
            <Button variant="destructive" onClick={handleRevoke} disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : "Xác nhận huỷ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      {viewTarget && (
        <Dialog open={!!viewTarget} onOpenChange={() => setViewTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Chi tiết phân phòng</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              {[
                ["Sinh viên", viewTarget.student.user.name],
                ["Mã sinh viên", viewTarget.student.studentCode],
                ["Phòng", `${viewTarget.room.code} - ${viewTarget.room.building.name}`],
                ["Ngày vào", formatDateTime(viewTarget.assignedAt)],
                ["Ngày ra", viewTarget.endedAt ? formatDateTime(viewTarget.endedAt) : "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-[var(--muted-foreground)]">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm items-center">
                <span className="text-[var(--muted-foreground)]">Trạng thái</span>
                <Badge variant={viewTarget.isActive ? "success" : "secondary"}>
                  {viewTarget.isActive ? "Đang ở" : "Đã rời"}
                </Badge>
              </div>
              {viewTarget.note && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-700 mb-1">Ghi chú:</p>
                  <p className="text-sm">{viewTarget.note}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewTarget(null)}>Đóng</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

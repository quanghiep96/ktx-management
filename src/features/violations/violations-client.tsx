"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Eye } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VIOLATION_LEVEL_LABELS, formatDate } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface ViolationRow {
  id: string;
  category: string;
  level: string;
  description: string;
  occurredAt: string;
  student: { user: { name: string | null; email: string | null } };
  disciplinaryAction: {
    id: string;
    actionType: string;
    blockReRegistration: boolean;
  } | null;
}

const LEVEL_VARIANT: Record<string, "warning" | "destructive" | "secondary" | "info"> = {
  WARNING: "warning",
  MINOR: "info",
  MAJOR: "destructive",
  SEVERE: "destructive",
};

const ACTION_LABELS: Record<string, string> = {
  WRITTEN_WARNING: "Cảnh cáo văn bản",
  FINE: "Phạt tiền",
  SUSPENSION: "Đình chỉ",
  EXPULSION: "Đuổi KTX",
  BAN_RE_REGISTRATION: "Cấm đăng ký",
};

export function ViolationsClient({ violations }: { violations: ViolationRow[] }) {
  const router = useRouter();
  const [viewTarget, setViewTarget] = useState<ViolationRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    studentEmail: "",
    category: "",
    level: "WARNING",
    description: "",
    occurredAt: new Date().toISOString().split("T")[0],
  });

  const handleCreate = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/violations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã ghi nhận vi phạm");
      setCreateOpen(false);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const columns: ColumnDef<ViolationRow>[] = [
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
    { accessorKey: "category", header: "Loại vi phạm" },
    {
      accessorKey: "level",
      header: "Mức độ",
      cell: ({ row }) => (
        <Badge variant={LEVEL_VARIANT[row.original.level] ?? "secondary"}>
          {VIOLATION_LEVEL_LABELS[row.original.level]}
        </Badge>
      ),
    },
    {
      id: "occurredAt",
      header: "Ngày vi phạm",
      cell: ({ row }) => formatDate(row.original.occurredAt),
    },
    {
      id: "action",
      header: "Biện pháp xử lý",
      cell: ({ row }) =>
        row.original.disciplinaryAction ? (
          <div>
            <span className="text-sm">{ACTION_LABELS[row.original.disciplinaryAction.actionType] ?? row.original.disciplinaryAction.actionType}</span>
            {row.original.disciplinaryAction.blockReRegistration && (
              <Badge variant="destructive" className="ml-2 text-xs">Cấm ĐK</Badge>
            )}
          </div>
        ) : (
          <span className="text-sm text-[var(--muted-foreground)]">Chưa xử lý</span>
        ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setViewTarget(row.original)}>
          <Eye className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý vi phạm"
        description={`${violations.length} vi phạm đã ghi nhận`}
        actions={
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Ghi nhận vi phạm
          </Button>
        }
      />

      <DataTable columns={columns} data={violations} emptyTitle="Chưa có vi phạm nào" />

      {/* View Dialog */}
      {viewTarget && (
        <Dialog open={!!viewTarget} onOpenChange={() => setViewTarget(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Chi tiết vi phạm</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Sinh viên</span>
                <span className="font-medium">{viewTarget.student.user.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Loại vi phạm</span>
                <span className="font-medium">{viewTarget.category}</span>
              </div>
              <div className="flex justify-between text-sm items-center">
                <span className="text-[var(--muted-foreground)]">Mức độ</span>
                <Badge variant={LEVEL_VARIANT[viewTarget.level] ?? "secondary"}>
                  {VIOLATION_LEVEL_LABELS[viewTarget.level]}
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted-foreground)]">Ngày vi phạm</span>
                <span>{formatDate(viewTarget.occurredAt)}</span>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-medium mb-1">Mô tả:</p>
                <p className="text-sm">{viewTarget.description}</p>
              </div>
              {viewTarget.disciplinaryAction && (
                <div className="rounded-lg bg-red-50 border border-red-100 p-3">
                  <p className="text-xs font-medium text-red-700 mb-1">Biện pháp xử lý:</p>
                  <p className="text-sm text-red-600">{ACTION_LABELS[viewTarget.disciplinaryAction.actionType]}</p>
                  {viewTarget.disciplinaryAction.blockReRegistration && (
                    <Badge variant="destructive" className="mt-1">Bị cấm đăng ký phòng</Badge>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewTarget(null)}>Đóng</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Ghi nhận vi phạm mới</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Email sinh viên *</Label>
              <Input
                value={form.studentEmail}
                onChange={(e) => setForm({ ...form, studentEmail: e.target.value })}
                placeholder="email@student.edu.vn"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Loại vi phạm *</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="VD: Vi phạm nội quy"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Mức độ</Label>
                <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WARNING">Cảnh cáo</SelectItem>
                    <SelectItem value="MINOR">Nhẹ</SelectItem>
                    <SelectItem value="MAJOR">Nặng</SelectItem>
                    <SelectItem value="SEVERE">Nghiêm trọng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Ngày vi phạm</Label>
              <Input type="date" value={form.occurredAt} onChange={(e) => setForm({ ...form, occurredAt: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Mô tả vi phạm *</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                placeholder="Mô tả chi tiết hành vi vi phạm..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Hủy</Button>
            <Button onClick={handleCreate} disabled={isLoading}>
              {isLoading ? "Đang lưu..." : "Ghi nhận"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

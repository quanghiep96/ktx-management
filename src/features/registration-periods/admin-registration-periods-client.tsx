"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Plus, Edit, Trash2, Calendar, Clock, CheckCircle2, XCircle,
  Loader2, Users, Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { cn, formatDate } from "@/lib/utils";

interface Semester {
  id: string;
  name: string;
  status: string;
}

interface PriorityGroup {
  id: string;
  code: string;
  name: string;
}

interface Period {
  id: string;
  name: string;
  round: number;
  startDate: string;
  endDate: string;
  status: "UPCOMING" | "OPEN" | "ACTIVE" | "CLOSED";
  allowedPriorityGroupIds: string[] | null;
  description: string | null;
  semester: { id: string; name: string };
  _count: { registrations: number };
}

interface Props {
  initialPeriods: Period[];
  semesters: Semester[];
  priorityGroups: PriorityGroup[];
}

const STATUS_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; className: string }> = {
  UPCOMING: { label: "Sắp mở", icon: Clock, className: "bg-slate-100 text-slate-700 border-slate-200" },
  OPEN: { label: "Đang mở", icon: CheckCircle2, className: "bg-green-100 text-green-700 border-green-200" },
  ACTIVE: { label: "Đang mở", icon: CheckCircle2, className: "bg-green-100 text-green-700 border-green-200" },
  CLOSED: { label: "Đã đóng", icon: XCircle, className: "bg-red-100 text-red-700 border-red-200" },
};

const EMPTY_FORM = {
  semesterId: "",
  name: "",
  round: 1,
  startDate: "",
  endDate: "",
  status: "UPCOMING" as "UPCOMING" | "OPEN" | "ACTIVE" | "CLOSED",
  allowedPriorityGroupIds: null as string[] | null,
  description: "",
};

export function AdminRegistrationPeriodsClient({ initialPeriods, semesters, priorityGroups }: Props) {
  const [periods, setPeriods] = useState(initialPeriods);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<Period | null>(null);
  const [deleting, setDeleting] = useState<Period | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [restrictGroups, setRestrictGroups] = useState(false);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, semesterId: semesters[0]?.id ?? "" });
    setRestrictGroups(false);
    setSelectedGroups([]);
    setDialogOpen(true);
  };

  const openEdit = (p: Period) => {
    setEditing(p);
    setForm({
      semesterId: p.semester.id,
      name: p.name,
      round: p.round,
      startDate: p.startDate.slice(0, 10),
      endDate: p.endDate.slice(0, 10),
      status: p.status,
      allowedPriorityGroupIds: p.allowedPriorityGroupIds,
      description: p.description ?? "",
    });
    const hasRestriction = p.allowedPriorityGroupIds !== null;
    setRestrictGroups(hasRestriction);
    setSelectedGroups(p.allowedPriorityGroupIds ?? []);
    setDialogOpen(true);
  };

  const toggleGroup = (id: string) => {
    setSelectedGroups((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!form.semesterId || !form.name || !form.startDate || !form.endDate) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }
    setLoading(true);
    const payload = {
      ...form,
      description: form.description || null,
      allowedPriorityGroupIds: restrictGroups ? (selectedGroups.length > 0 ? selectedGroups : null) : null,
    };
    try {
      const url = editing
        ? `/api/admin/registration-periods/${editing.id}`
        : "/api/admin/registration-periods";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Lỗi");
      const saved = await res.json();
      if (editing) {
        setPeriods((prev) => prev.map((p) => (p.id === editing.id ? { ...p, ...saved } : p)));
        toast.success("Đã cập nhật đợt đăng ký");
      } else {
        setPeriods((prev) => [{ ...saved, _count: { registrations: 0 } }, ...prev]);
        toast.success("Đã tạo đợt đăng ký mới");
      }
      setDialogOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/registration-periods/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Lỗi");
      setPeriods((prev) => prev.filter((p) => p.id !== deleting.id));
      toast.success("Đã xoá đợt đăng ký");
      setDeleteOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setLoading(false);
    }
  };

  // Group periods by semester
  const bySemester = periods.reduce<Record<string, { name: string; periods: Period[] }>>(
    (acc, p) => {
      const key = p.semester.id;
      if (!acc[key]) acc[key] = { name: p.semester.name, periods: [] };
      acc[key].periods.push(p);
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Tạo các đợt đăng ký theo từng học kỳ, phân quyền theo diện ưu tiên
        </p>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Tạo đợt đăng ký
        </Button>
      </div>

      {Object.entries(bySemester).map(([semId, { name, periods: ps }]) => (
        <div key={semId}>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {name}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ps.sort((a, b) => a.round - b.round).map((p) => {
              const cfg = STATUS_CONFIG[p.status];
              const Icon = cfg.icon;
              return (
                <Card key={p.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="text-sm truncate">{p.name}</CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">Đợt {p.round}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(p)}>
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-red-500 hover:text-red-700"
                          onClick={() => { setDeleting(p); setDeleteOpen(true); }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium", cfg.className)}>
                        <Icon className="h-3 w-3" />
                        {cfg.label}
                      </span>
                      {p.allowedPriorityGroupIds !== null ? (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border bg-yellow-50 border-yellow-200 text-yellow-700">
                          <Lock className="h-3 w-3" />
                          Hạn chế
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border bg-blue-50 border-blue-200 text-blue-700">
                          <Users className="h-3 w-3" />
                          Tất cả
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(p.startDate)} → {formatDate(p.endDate)}
                    </p>
                    {p.allowedPriorityGroupIds && p.allowedPriorityGroupIds.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Diện:{" "}
                        {p.allowedPriorityGroupIds
                          .map((gid) => priorityGroups.find((g) => g.id === gid)?.name ?? gid)
                          .join(", ")}
                      </p>
                    )}
                    {p.description && (
                      <p className="text-xs text-muted-foreground truncate">{p.description}</p>
                    )}
                    <p className="text-xs font-medium text-muted-foreground border-t pt-1">
                      {p._count.registrations} đơn đăng ký
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}

      {periods.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Calendar className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Chưa có đợt đăng ký nào. Nhấn "Tạo đợt đăng ký" để thêm mới.</p>
        </div>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Chỉnh sửa đợt đăng ký" : "Tạo đợt đăng ký mới"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Học kỳ <span className="text-red-500">*</span></Label>
              <Select value={form.semesterId} onValueChange={(v) => setForm({ ...form, semesterId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn học kỳ..." />
                </SelectTrigger>
                <SelectContent>
                  {semesters.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Tên đợt <span className="text-red-500">*</span></Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="VD: Đợt 1 - Sinh viên chính sách"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Số đợt</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.round}
                  onChange={(e) => setForm({ ...form, round: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Ngày bắt đầu <span className="text-red-500">*</span></Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ngày kết thúc <span className="text-red-500">*</span></Label>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Trạng thái</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as typeof form.status })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPCOMING">Sắp mở</SelectItem>
                  <SelectItem value="OPEN">Đang mở</SelectItem>
                  <SelectItem value="CLOSED">Đã đóng</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority group restriction */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="restrict-groups"
                  checked={restrictGroups}
                  onChange={(e) => setRestrictGroups(e.target.checked)}
                  className="rounded"
                />
                <Label htmlFor="restrict-groups" className="cursor-pointer text-sm font-normal">
                  Giới hạn theo diện ưu tiên
                </Label>
              </div>
              {restrictGroups && (
                <div className="rounded-lg border p-3 space-y-2">
                  <p className="text-xs text-muted-foreground">Chỉ sinh viên thuộc các diện được chọn mới đăng ký được:</p>
                  <div className="flex flex-wrap gap-2">
                    {priorityGroups.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGroup(g.id)}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-xs border transition-colors",
                          selectedGroups.includes(g.id)
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        {g.code} — {g.name}
                      </button>
                    ))}
                  </div>
                  {selectedGroups.length === 0 && (
                    <p className="text-xs text-yellow-600">Chưa chọn diện nào — đợt sẽ mở cho tất cả</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="Mô tả thêm về đợt đăng ký này"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
            <Button onClick={handleSave} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? "Lưu thay đổi" : "Tạo đợt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Xác nhận xoá</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Xoá đợt <span className="font-medium text-foreground">{deleting?.name}</span>? Không thể hoàn tác.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Huỷ</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Xoá"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

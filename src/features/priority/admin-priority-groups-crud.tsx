"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Edit, Trash2, Shield, Loader2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";

interface PriorityGroup {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priorityScore: number;
  discountRate: number;
  priority: number;
  requiredDocuments: Array<{ name: string; description: string }> | null;
  _count: { students: number; applications: number };
}

interface Props {
  initialGroups: PriorityGroup[];
}

const EMPTY_FORM = {
  code: "",
  name: "",
  description: "",
  priorityScore: 0,
  discountRate: 0,
  priority: 0,
};

export function AdminPriorityGroupsCrud({ initialGroups }: Props) {
  const [groups, setGroups] = useState(initialGroups);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<PriorityGroup | null>(null);
  const [deleting, setDeleting] = useState<PriorityGroup | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (g: PriorityGroup) => {
    setEditing(g);
    setForm({
      code: g.code,
      name: g.name,
      description: g.description ?? "",
      priorityScore: g.priorityScore,
      discountRate: g.discountRate,
      priority: g.priority,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) {
      toast.error("Mã nhóm và tên nhóm không được để trống");
      return;
    }
    setLoading(true);
    try {
      const url = editing
        ? `/api/admin/priority-groups/${editing.id}`
        : "/api/admin/priority-groups";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          description: form.description || null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Lỗi");
      const saved = await res.json();
      if (editing) {
        setGroups((prev) =>
          prev.map((g) => (g.id === editing.id ? { ...g, ...saved } : g))
        );
        toast.success("Đã cập nhật nhóm ưu tiên");
      } else {
        setGroups((prev) => [...prev, { ...saved, _count: { students: 0, applications: 0 } }]);
        toast.success("Đã tạo nhóm ưu tiên mới");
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
      const res = await fetch(`/api/admin/priority-groups/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Lỗi");
      setGroups((prev) => prev.filter((g) => g.id !== deleting.id));
      toast.success("Đã xoá nhóm ưu tiên");
      setDeleteOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Cấu hình các diện ưu tiên, điểm cộng và mức đãi ngộ
        </p>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Thêm nhóm
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {groups.map((g) => (
          <Card key={g.id} className="relative">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                    <Shield className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-sm truncate">{g.name}</CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">{g.code}</p>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(g)}>
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-red-500 hover:text-red-700"
                    onClick={() => { setDeleting(g); setDeleteOpen(true); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {g.description && (
                <p className="text-xs text-muted-foreground">{g.description}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">
                  Điểm cộng: {g.priorityScore}
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    g.discountRate === 100
                      ? "text-green-700 border-green-300 bg-green-50"
                      : g.discountRate > 0
                      ? "text-blue-700 border-blue-300 bg-blue-50"
                      : ""
                  }
                >
                  {g.discountRate === 100
                    ? "Miễn 100% tiền phòng"
                    : g.discountRate > 0
                    ? `Giảm ${g.discountRate}% tiền phòng`
                    : "Không giảm giá"}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1 border-t">
                <span>{g._count.students} sinh viên</span>
                <span>·</span>
                <span>{g._count.applications} đơn đăng ký</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {groups.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Shield className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Chưa có nhóm ưu tiên nào. Nhấn "Thêm nhóm" để tạo mới.</p>
        </div>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Chỉnh sửa nhóm ưu tiên" : "Thêm nhóm ưu tiên"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Mã nhóm <span className="text-red-500">*</span></Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="VD: CS01"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Thứ tự ưu tiên</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Tên hiển thị <span className="text-red-500">*</span></Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="VD: Con thương binh, liệt sĩ"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mô tả</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="Mô tả ngắn về đối tượng ưu tiên"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Điểm cộng ưu tiên</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.priorityScore}
                  onChange={(e) => setForm({ ...form, priorityScore: Number(e.target.value) })}
                  placeholder="0"
                />
                <p className="text-xs text-muted-foreground">Điểm dùng để xếp hạng xét phòng</p>
              </div>
              <div className="space-y-1.5">
                <Label>Mức giảm tiền phòng (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.discountRate}
                  onChange={(e) => setForm({ ...form, discountRate: Number(e.target.value) })}
                  placeholder="0"
                />
                <p className="text-xs text-muted-foreground">0 = không giảm, 100 = miễn 100%</p>
              </div>
            </div>
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 flex gap-2 text-xs text-blue-700">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>Giấy tờ bắt buộc theo từng nhóm được cấu hình trong file <code>priority-docs.ts</code></span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
            <Button onClick={handleSave} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? "Lưu thay đổi" : "Tạo nhóm"}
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
            Xoá nhóm <span className="font-medium text-foreground">{deleting?.name}</span>? Hành động này không thể hoàn tác.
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

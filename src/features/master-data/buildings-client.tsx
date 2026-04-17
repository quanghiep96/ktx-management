"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Building2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { buildingSchema, type BuildingInput } from "@/lib/validators/room";
import { BUILDING_GENDER_POLICY_LABELS } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface BuildingRow {
  id: string;
  code: string;
  name: string;
  genderPolicy: string;
  floors: number;
  status: string;
  description: string | null;
  roomCount: number;
  totalCapacity: number;
  totalOccupancy: number;
}

interface BuildingsClientProps {
  buildings: BuildingRow[];
}

export function BuildingsClient({ buildings }: BuildingsClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<BuildingRow | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<BuildingInput>({
    resolver: zodResolver(buildingSchema),
    defaultValues: { genderPolicy: "MIXED", status: "ACTIVE", floors: 5 },
  });

  const openCreate = () => {
    setEditTarget(null);
    reset({ genderPolicy: "MIXED", status: "ACTIVE", floors: 5 });
    setOpen(true);
  };

  const openEdit = (building: BuildingRow) => {
    setEditTarget(building);
    reset({
      code: building.code,
      name: building.name,
      genderPolicy: building.genderPolicy as BuildingInput["genderPolicy"],
      floors: building.floors,
      status: building.status as BuildingInput["status"],
      description: building.description ?? "",
    });
    setOpen(true);
  };

  const onSubmit = async (data: BuildingInput) => {
    setIsLoading(true);
    try {
      const url = editTarget ? `/api/admin/buildings/${editTarget.id}` : "/api/admin/buildings";
      const method = editTarget ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Có lỗi xảy ra");
      }

      toast.success(editTarget ? "Cập nhật tòa nhà thành công!" : "Thêm tòa nhà thành công!");
      setOpen(false);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bạn có chắc muốn xóa tòa nhà này?")) return;
    try {
      const res = await fetch(`/api/admin/buildings/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Xóa thất bại");
      toast.success("Đã xóa tòa nhà");
      router.refresh();
    } catch {
      toast.error("Không thể xóa tòa nhà này");
    }
  };

  const columns: ColumnDef<BuildingRow>[] = [
    {
      accessorKey: "code",
      header: "Mã",
      cell: ({ row }) => (
        <span className="font-mono text-sm font-medium">{row.original.code}</span>
      ),
    },
    {
      accessorKey: "name",
      header: "Tên tòa nhà",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[var(--primary)]" />
          <span className="font-medium">{row.original.name}</span>
        </div>
      ),
    },
    {
      accessorKey: "genderPolicy",
      header: "Đối tượng",
      cell: ({ row }) => (
        <Badge variant="secondary">
          {BUILDING_GENDER_POLICY_LABELS[row.original.genderPolicy] ?? row.original.genderPolicy}
        </Badge>
      ),
    },
    {
      accessorKey: "floors",
      header: "Số tầng",
    },
    {
      id: "rooms",
      header: "Phòng",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.roomCount} phòng</span>
      ),
    },
    {
      id: "occupancy",
      header: "Lấp đầy",
      cell: ({ row }) => {
        const pct =
          row.original.totalCapacity > 0
            ? Math.round((row.original.totalOccupancy / row.original.totalCapacity) * 100)
            : 0;
        return (
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--primary)]"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-xs text-[var(--muted-foreground)]">
              {row.original.totalOccupancy}/{row.original.totalCapacity}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "ACTIVE" ? "success" : row.original.status === "UNDER_MAINTENANCE" ? "warning" : "secondary"}>
          {row.original.status === "ACTIVE" ? "Hoạt động" : row.original.status === "UNDER_MAINTENANCE" ? "Bảo trì" : "Ngừng"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(row.original)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={() => handleDelete(row.original.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý tòa nhà"
        description={`${buildings.length} tòa nhà trong hệ thống`}
        actions={
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Thêm tòa nhà
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={buildings}
        searchKey="name"
        searchPlaceholder="Tìm kiếm tòa nhà..."
        emptyTitle="Chưa có tòa nhà nào"
        emptyDescription="Bắt đầu bằng cách thêm tòa nhà đầu tiên"
      />

      {/* Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Chỉnh sửa tòa nhà" : "Thêm tòa nhà mới"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Mã tòa nhà *</Label>
                <Input {...register("code")} placeholder="VD: A, B, KTX1" />
                {errors.code && <p className="text-xs text-red-500">{errors.code.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Số tầng *</Label>
                <Input {...register("floors")} type="number" min={1} />
                {errors.floors && <p className="text-xs text-red-500">{errors.floors.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Tên tòa nhà *</Label>
              <Input {...register("name")} placeholder="VD: Tòa nhà A" />
              {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Đối tượng</Label>
                <Select
                  value={watch("genderPolicy")}
                  onValueChange={(v) => setValue("genderPolicy", v as BuildingInput["genderPolicy"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MIXED">Hỗn hợp</SelectItem>
                    <SelectItem value="MALE_ONLY">Nam</SelectItem>
                    <SelectItem value="FEMALE_ONLY">Nữ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Trạng thái</Label>
                <Select
                  value={watch("status")}
                  onValueChange={(v) => setValue("status", v as BuildingInput["status"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Hoạt động</SelectItem>
                    <SelectItem value="INACTIVE">Ngừng</SelectItem>
                    <SelectItem value="UNDER_MAINTENANCE">Bảo trì</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Mô tả</Label>
              <Textarea {...register("description")} placeholder="Mô tả về tòa nhà..." rows={2} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Đang lưu..." : editTarget ? "Cập nhật" : "Thêm mới"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, BedDouble } from "lucide-react";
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
import { roomSchema, type RoomInput } from "@/lib/validators/room";
import { ROOM_STATUS_LABELS, formatCurrency } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface RoomRow {
  id: string;
  code: string;
  buildingId: string;
  floor: number;
  capacity: number;
  occupancy: number;
  status: string;
  monthlyPrice: number;
  description: string | null;
  building: { name: string; code: string };
}

interface BuildingOption {
  id: string;
  name: string;
  code: string;
  genderPolicy: string;
  status: string;
}

interface RoomsClientProps {
  rooms: RoomRow[];
  buildings: BuildingOption[];
}

export function RoomsClient({ rooms, buildings }: RoomsClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<RoomRow | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<RoomInput>({
    resolver: zodResolver(roomSchema),
    defaultValues: { status: "AVAILABLE", floor: 1, capacity: 4 },
  });

  const openCreate = () => {
    setEditTarget(null);
    reset({ status: "AVAILABLE", floor: 1, capacity: 4 });
    setOpen(true);
  };

  const openEdit = (room: RoomRow) => {
    setEditTarget(room);
    reset({
      code: room.code,
      buildingId: room.buildingId,
      floor: room.floor,
      capacity: room.capacity,
      status: room.status as RoomInput["status"],
      monthlyPrice: Number(room.monthlyPrice),
      description: room.description ?? "",
    });
    setOpen(true);
  };

  const watchedCapacity = watch("capacity");

  // Auto-update status when capacity changes in edit mode
  const handleCapacityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newCapacity = Number(e.target.value);
    if (editTarget && newCapacity === editTarget.occupancy) {
      setValue("status", "FULL");
    } else if (editTarget && newCapacity > editTarget.occupancy && watch("status") === "FULL") {
      setValue("status", "AVAILABLE");
    }
  };

  const onSubmit = async (data: RoomInput) => {
    // Client-side guard: capacity must be >= current occupancy
    if (editTarget && data.capacity < editTarget.occupancy) {
      toast.error(
        `Sức chứa không được nhỏ hơn số người đang ở hiện tại (${editTarget.occupancy} người)`
      );
      return;
    }
    setIsLoading(true);
    try {
      const url = editTarget ? `/api/admin/rooms/${editTarget.id}` : "/api/admin/rooms";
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
      toast.success(editTarget ? "Cập nhật phòng thành công!" : "Thêm phòng thành công!");
      setOpen(false);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bạn có chắc muốn xóa phòng này?")) return;
    try {
      const res = await fetch(`/api/admin/rooms/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      toast.success("Đã xóa phòng");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể xóa phòng");
    }
  };

  const columns: ColumnDef<RoomRow>[] = [
    {
      accessorKey: "code",
      header: "Mã phòng",
      cell: ({ row }) => (
        <span className="font-mono font-medium">{row.original.code}</span>
      ),
    },
    {
      id: "building",
      header: "Tòa nhà",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <BedDouble className="h-4 w-4 text-[var(--primary)]" />
          <span>{row.original.building.name}</span>
        </div>
      ),
    },
    {
      accessorKey: "floor",
      header: "Tầng",
    },
    {
      id: "occupancy",
      header: "Sức chứa",
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.occupancy}/{row.original.capacity} người
        </span>
      ),
    },
    {
      accessorKey: "monthlyPrice",
      header: "Tiền thuê/tháng",
      cell: ({ row }) => (
        <span className="font-medium">{formatCurrency(row.original.monthlyPrice)}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "AVAILABLE" ? "success" :
            row.original.status === "FULL" ? "secondary" :
            row.original.status === "UNDER_MAINTENANCE" ? "warning" : "destructive"
          }
        >
          {ROOM_STATUS_LABELS[row.original.status]}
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
        title="Quản lý phòng ở"
        description={`${rooms.length} phòng trong hệ thống`}
        actions={
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Thêm phòng
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={rooms}
        searchKey="code"
        searchPlaceholder="Tìm theo mã phòng..."
        emptyTitle="Chưa có phòng nào"
        emptyDescription="Bắt đầu bằng cách thêm phòng đầu tiên"
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Chỉnh sửa phòng" : "Thêm phòng mới"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Mã phòng *</Label>
                <Input {...register("code")} placeholder="VD: A101" />
                {errors.code && <p className="text-xs text-red-500">{errors.code.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Tòa nhà *</Label>
                <Select value={watch("buildingId")} onValueChange={(v) => setValue("buildingId", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn tòa nhà" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildings.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.buildingId && <p className="text-xs text-red-500">{errors.buildingId.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Tầng *</Label>
                <Input {...register("floor")} type="number" min={1} />
              </div>
              <div className="space-y-1.5">
                <Label>Sức chứa *</Label>
                <Input
                  {...register("capacity")}
                  type="number"
                  min={editTarget ? editTarget.occupancy : 1}
                  onChange={(e) => {
                    register("capacity").onChange(e);
                    handleCapacityChange(e);
                  }}
                />
                {editTarget && editTarget.occupancy > 0 && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Đang ở: {editTarget.occupancy} người
                    {watchedCapacity !== undefined && Number(watchedCapacity) < editTarget.occupancy && (
                      <span className="text-red-500 ml-1">
                        · Tối thiểu {editTarget.occupancy}
                      </span>
                    )}
                    {watchedCapacity !== undefined && Number(watchedCapacity) === editTarget.occupancy && editTarget.occupancy > 0 && (
                      <span className="text-amber-600 ml-1">· Sẽ chuyển thành "Đầy"</span>
                    )}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Trạng thái</Label>
                <Select value={watch("status")} onValueChange={(v) => setValue("status", v as RoomInput["status"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AVAILABLE">Còn chỗ</SelectItem>
                    <SelectItem value="FULL">Đầy</SelectItem>
                    <SelectItem value="UNDER_MAINTENANCE">Bảo trì</SelectItem>
                    <SelectItem value="CLOSED">Đóng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Tiền thuê/tháng (VND) *</Label>
              <Input {...register("monthlyPrice")} type="number" min={0} placeholder="VD: 500000" />
              {errors.monthlyPrice && <p className="text-xs text-red-500">{errors.monthlyPrice.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Mô tả</Label>
              <Textarea {...register("description")} rows={2} placeholder="Mô tả phòng..." />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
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

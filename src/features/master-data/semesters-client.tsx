"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil } from "lucide-react";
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
import { SEMESTER_STATUS_LABELS, formatDate } from "@/lib/utils";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";

const semesterSchema = z.object({
  name: z.string().min(3),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  status: z.enum(["UPCOMING", "ACTIVE", "CLOSED"]),
});

type SemesterInput = z.infer<typeof semesterSchema>;

interface SemRow {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  _count: { registrationPeriods: number; registrations: number };
}

export function SemestersClient({ semesters }: { semesters: SemRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SemRow | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<SemesterInput>({
    resolver: zodResolver(semesterSchema),
    defaultValues: { status: "UPCOMING" },
  });

  const openCreate = () => { setEditTarget(null); reset({ status: "UPCOMING" }); setOpen(true); };
  const openEdit = (s: SemRow) => {
    setEditTarget(s);
    reset({
      name: s.name,
      startDate: new Date(s.startDate).toISOString().split("T")[0],
      endDate: new Date(s.endDate).toISOString().split("T")[0],
      status: s.status as SemesterInput["status"],
    });
    setOpen(true);
  };

  const onSubmit = async (data: SemesterInput) => {
    setIsLoading(true);
    try {
      const url = editTarget ? `/api/admin/semesters/${editTarget.id}` : "/api/admin/semesters";
      const method = editTarget ? "PUT" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(editTarget ? "Cập nhật thành công!" : "Thêm học kỳ thành công!");
      setOpen(false);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const columns: ColumnDef<SemRow>[] = [
    { accessorKey: "name", header: "Tên học kỳ", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { id: "startDate", header: "Bắt đầu", cell: ({ row }) => formatDate(row.original.startDate) },
    { id: "endDate", header: "Kết thúc", cell: ({ row }) => formatDate(row.original.endDate) },
    { id: "regs", header: "Đơn đăng ký", cell: ({ row }) => <span>{row.original._count.registrations}</span> },
    {
      accessorKey: "status", header: "Trạng thái",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "ACTIVE" ? "success" : row.original.status === "CLOSED" ? "secondary" : "warning"}>
          {SEMESTER_STATUS_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: "actions", header: "",
      cell: ({ row }) => (
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(row.original)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý học kỳ"
        description={`${semesters.length} học kỳ`}
        actions={<Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" />Thêm học kỳ</Button>}
      />
      <DataTable columns={columns} data={semesters} searchKey="name" searchPlaceholder="Tìm học kỳ..." emptyTitle="Chưa có học kỳ nào" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? "Chỉnh sửa học kỳ" : "Thêm học kỳ"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Tên học kỳ *</Label>
              <Input {...register("name")} placeholder="VD: Học kỳ 1 - 2024/2025" />
              {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Ngày bắt đầu</Label>
                <Input type="date" {...register("startDate")} />
              </div>
              <div className="space-y-1.5">
                <Label>Ngày kết thúc</Label>
                <Input type="date" {...register("endDate")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Trạng thái</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as SemesterInput["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPCOMING">Sắp tới</SelectItem>
                  <SelectItem value="ACTIVE">Đang diễn ra</SelectItem>
                  <SelectItem value="CLOSED">Đã kết thúc</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
              <Button type="submit" disabled={isLoading}>{isLoading ? "Đang lưu..." : editTarget ? "Cập nhật" : "Thêm mới"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { USER_STATUS_LABELS, GENDER_LABELS, formatDate, getInitials } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface StudentRow {
  id: string;
  studentCode: string;
  gender: string;
  faculty: string;
  className: string;
  phone: string | null;
  address: string | null;
  emergencyContact: string | null;
  dateOfBirth: string;
  priorityGroupId: string | null;
  onboardingDone: boolean;
  user: {
    name: string | null;
    email: string | null;
    image: string | null;
    status: string;
    createdAt: string;
  };
  priorityGroup: { id: string; name: string } | null;
  contracts: Array<{
    room: { code: string; building: { name: string } };
  }>;
}

interface PriorityGroupOption {
  id: string;
  name: string;
}

interface StudentsClientProps {
  students: StudentRow[];
  priorityGroups: PriorityGroupOption[];
}

export function StudentsClient({ students, priorityGroups }: StudentsClientProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [editTarget, setEditTarget] = useState<StudentRow | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    faculty: "",
    className: "",
    address: "",
    emergencyContact: "",
    priorityGroupId: "",
    dateOfBirth: "",
    gender: "",
  });

  const openEdit = (student: StudentRow) => {
    setEditTarget(student);
    setEditForm({
      name: student.user.name ?? "",
      phone: student.phone ?? "",
      faculty: student.faculty,
      className: student.className,
      address: student.address ?? "",
      emergencyContact: student.emergencyContact ?? "",
      priorityGroupId: student.priorityGroupId ?? "",
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.split("T")[0] : "",
      gender: student.gender,
    });
  };

  const handleSave = async () => {
    if (!editTarget) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/students/${editTarget.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã cập nhật hồ sơ sinh viên");
      setEditTarget(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const columns: ColumnDef<StudentRow>[] = [
    {
      id: "student",
      header: "Sinh viên",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={row.original.user.image ?? undefined} />
            <AvatarFallback className="text-xs">{getInitials(row.original.user.name)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">{row.original.user.name}</p>
            <p className="text-xs text-[var(--muted-foreground)]">{row.original.user.email}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "studentCode",
      header: "Mã sinh viên",
      cell: ({ row }) => <span className="font-mono text-sm">{row.original.studentCode}</span>,
    },
    {
      accessorKey: "gender",
      header: "Giới tính",
      cell: ({ row }) => <span>{GENDER_LABELS[row.original.gender] ?? row.original.gender}</span>,
    },
    {
      accessorKey: "faculty",
      header: "Khoa",
    },
    {
      accessorKey: "className",
      header: "Lớp",
    },
    {
      id: "room",
      header: "Phòng hiện tại",
      cell: ({ row }) => {
        const contract = row.original.contracts[0];
        if (!contract) return <span className="text-[var(--muted-foreground)]">Chưa có</span>;
        return (
          <span className="text-sm font-medium">
            {contract.room.code} - {contract.room.building.name}
          </span>
        );
      },
    },
    {
      id: "priority",
      header: "Nhóm ưu tiên",
      cell: ({ row }) =>
        row.original.priorityGroup ? (
          <Badge variant="info">{row.original.priorityGroup.name}</Badge>
        ) : (
          <span className="text-[var(--muted-foreground)] text-sm">—</span>
        ),
    },
    {
      id: "status",
      header: "Trạng thái TK",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.user.status === "ACTIVE"
              ? "success"
              : row.original.user.status === "LOCKED"
              ? "destructive"
              : "secondary"
          }
        >
          {USER_STATUS_LABELS[row.original.user.status]}
        </Badge>
      ),
    },
    {
      id: "joinDate",
      header: "Ngày tham gia",
      cell: ({ row }) => (
        <span className="text-sm text-[var(--muted-foreground)]">
          {formatDate(row.original.user.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => openEdit(row.original)}
        >
          <Edit className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý sinh viên"
        description={`${students.length} sinh viên đã đăng ký`}
      />
      <DataTable
        columns={columns}
        data={students}
        searchKey="studentCode"
        searchPlaceholder="Tìm theo mã sinh viên..."
        emptyTitle="Chưa có sinh viên nào"
        emptyDescription="Sinh viên sẽ xuất hiện ở đây khi họ đăng nhập và hoàn thiện hồ sơ"
      />

      {/* Edit Dialog */}
      <Dialog open={!!editTarget} onOpenChange={() => setEditTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa hồ sơ sinh viên</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <Label>Họ và tên</Label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Họ và tên..."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Giới tính</Label>
                <Select
                  value={editForm.gender}
                  onValueChange={(v) => setEditForm({ ...editForm, gender: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Nam</SelectItem>
                    <SelectItem value="FEMALE">Nữ</SelectItem>
                    <SelectItem value="OTHER">Khác</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Ngày sinh</Label>
                <Input
                  type="date"
                  value={editForm.dateOfBirth}
                  onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Khoa/Viện</Label>
                <Input
                  value={editForm.faculty}
                  onChange={(e) => setEditForm({ ...editForm, faculty: e.target.value })}
                  placeholder="Khoa/Viện..."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Lớp</Label>
                <Input
                  value={editForm.className}
                  onChange={(e) => setEditForm({ ...editForm, className: e.target.value })}
                  placeholder="Lớp..."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Số điện thoại</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="0912345678"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Liên hệ khẩn cấp</Label>
                <Input
                  value={editForm.emergencyContact}
                  onChange={(e) => setEditForm({ ...editForm, emergencyContact: e.target.value })}
                  placeholder="Tên - SĐT"
                />
              </div>

              <div className="space-y-1.5 col-span-2">
                <Label>Địa chỉ</Label>
                <Textarea
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  rows={2}
                  placeholder="Địa chỉ thường trú..."
                />
              </div>

              <div className="space-y-1.5 col-span-2">
                <Label>Nhóm ưu tiên</Label>
                <Select
                  value={editForm.priorityGroupId || "none"}
                  onValueChange={(v) => setEditForm({ ...editForm, priorityGroupId: v === "none" ? "" : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn nhóm ưu tiên..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Không có</SelectItem>
                    {priorityGroups.map((pg) => (
                      <SelectItem key={pg.id} value={pg.id}>
                        {pg.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>Hủy</Button>
            <Button onClick={handleSave} disabled={isLoading}>
              {isLoading ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

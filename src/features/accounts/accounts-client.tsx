"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Lock, Unlock } from "lucide-react";
import { ROLE_LABELS, USER_STATUS_LABELS, formatDateTime, getInitials } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface UserRow {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  status: string;
  createdAt: string;
  studentProfile: { studentCode: string; faculty: string } | null;
}

export function AccountsClient({ users }: { users: UserRow[] }) {
  const router = useRouter();

  const toggleLock = async (id: string, status: string) => {
    const newStatus = status === "LOCKED" ? "ACTIVE" : "LOCKED";
    try {
      const res = await fetch(`/api/admin/accounts/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Có lỗi xảy ra");
      toast.success(newStatus === "LOCKED" ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản");
      router.refresh();
    } catch {
      toast.error("Không thể thay đổi trạng thái tài khoản");
    }
  };

  const columns: ColumnDef<UserRow>[] = [
    {
      id: "user",
      header: "Người dùng",
      filterFn: (row, _columnId, filterValue: string) => {
        const q = filterValue.toLowerCase();
        return (
          (row.original.name ?? "").toLowerCase().includes(q) ||
          row.original.email.toLowerCase().includes(q)
        );
      },
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={row.original.image ?? undefined} />
            <AvatarFallback className="text-xs">{getInitials(row.original.name)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">{row.original.name ?? "—"}</p>
            <p className="text-xs text-[var(--muted-foreground)]">{row.original.email}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "role",
      header: "Vai trò",
      cell: ({ row }) => (
        <Badge variant={row.original.role === "ADMIN" ? "default" : row.original.role === "ACCOUNTANT" ? "info" : "secondary"}>
          {ROLE_LABELS[row.original.role] ?? row.original.role}
        </Badge>
      ),
    },
    {
      id: "studentCode",
      header: "Mã sinh viên",
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.studentProfile?.studentCode ?? "—"}</span>
      ),
    },
    {
      id: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "ACTIVE" ? "success" : row.original.status === "LOCKED" ? "destructive" : "secondary"}>
          {USER_STATUS_LABELS[row.original.status] ?? row.original.status}
        </Badge>
      ),
    },
    {
      id: "createdAt",
      header: "Ngày tạo",
      cell: ({ row }) => <span className="text-sm text-[var(--muted-foreground)]">{formatDateTime(row.original.createdAt)}</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          className={row.original.status === "LOCKED" ? "text-green-600 hover:bg-green-50" : "text-red-500 hover:bg-red-50"}
          onClick={() => toggleLock(row.original.id, row.original.status)}
        >
          {row.original.status === "LOCKED" ? (
            <><Unlock className="h-3.5 w-3.5 mr-1" />Mở khóa</>
          ) : (
            <><Lock className="h-3.5 w-3.5 mr-1" />Khóa</>
          )}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Quản lý tài khoản" description={`${users.length} tài khoản`} />
      <DataTable columns={columns} data={users} searchKey="user" searchPlaceholder="Tìm theo tên hoặc email..." emptyTitle="Chưa có tài khoản nào" />
    </>
  );
}

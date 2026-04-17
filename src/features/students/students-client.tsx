"use client";

import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { USER_STATUS_LABELS, GENDER_LABELS, formatDate, getInitials } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface StudentRow {
  id: string;
  studentCode: string;
  gender: string;
  faculty: string;
  className: string;
  phone: string | null;
  onboardingDone: boolean;
  user: {
    name: string | null;
    email: string | null;
    image: string | null;
    status: string;
    createdAt: string;
  };
  priorityGroup: { name: string } | null;
  contracts: Array<{
    room: { code: string; building: { name: string } };
  }>;
}

interface StudentsClientProps {
  students: StudentRow[];
}

export function StudentsClient({ students }: StudentsClientProps) {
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
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.studentCode}</span>
      ),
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
            row.original.user.status === "ACTIVE" ? "success" :
            row.original.user.status === "LOCKED" ? "destructive" : "secondary"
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
    </>
  );
}

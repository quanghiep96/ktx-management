"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import { DEBT_STATUS_LABELS, formatCurrency, formatDate } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface DebtRow {
  id: string;
  amount: number;
  dueDate: string;
  status: string;
  note: string | null;
  student: { user: { name: string | null; email: string | null } };
}

export function DebtManagementClient({ debts }: { debts: DebtRow[] }) {
  const router = useRouter();

  const handleMarkPaid = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/debts/${id}/mark-paid`, { method: "POST" });
      if (!res.ok) throw new Error("Có lỗi xảy ra");
      toast.success("Đã đánh dấu đã thanh toán");
      router.refresh();
    } catch {
      toast.error("Không thể cập nhật trạng thái");
    }
  };

  const unpaidTotal = debts
    .filter((d) => d.status === "UNPAID")
    .reduce((s, d) => s + Number(d.amount), 0);

  const columns: ColumnDef<DebtRow>[] = [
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
    {
      id: "amount",
      header: "Số tiền nợ",
      cell: ({ row }) => (
        <span className="font-semibold text-red-600">{formatCurrency(row.original.amount)}</span>
      ),
    },
    {
      id: "dueDate",
      header: "Hạn thanh toán",
      cell: ({ row }) => {
        const isOverdue = row.original.status === "UNPAID" && new Date(row.original.dueDate) < new Date();
        
        return (
          <span className={isOverdue ? "text-red-600 font-medium" : ""}>
            {formatDate(row.original.dueDate)}
            {isOverdue && " (Quá hạn)"}
          </span>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "PAID" ? "success" :
            row.original.status === "WAIVED" ? "secondary" : "destructive"
          }
        >
          {DEBT_STATUS_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: "note",
      header: "Ghi chú",
      cell: ({ row }) => (
        <span className="text-sm text-[var(--muted-foreground)]">{row.original.note ?? "—"}</span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) =>
        row.original.status === "UNPAID" ? (
          <Button
            variant="ghost" size="sm"
            className="text-green-600 hover:bg-green-50"
            onClick={() => handleMarkPaid(row.original.id)}
          >
            <CheckCircle2 className="h-4 w-4 mr-1" />
            Đã trả
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý công nợ"
        description={`Tổng nợ chưa thanh toán: ${formatCurrency(unpaidTotal)}`}
      />
      <DataTable
        columns={columns}
        data={debts}
        emptyTitle="Không có công nợ nào"
      />
    </>
  );
}

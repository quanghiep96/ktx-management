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
import { CONTRACT_STATUS_LABELS, formatCurrency, formatDate } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface ContractRow {
  id: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  status: string;
  student: { user: { name: string | null; email: string | null } };
  room: { code: string; building: { name: string } };
}

export function ContractsClient({ contracts }: { contracts: ContractRow[] }) {
  const router = useRouter();
  const [viewTarget, setViewTarget] = useState<ContractRow | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleEnd = async (id: string) => {
    if (!confirm("Bạn có chắc muốn chấm dứt hợp đồng này?")) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/contracts/${id}/terminate`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã chấm dứt hợp đồng");
      setViewTarget(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  const columns: ColumnDef<ContractRow>[] = [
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
      id: "room",
      header: "Phòng",
      cell: ({ row }) => <span className="font-medium">{row.original.room.code} - {row.original.room.building.name}</span>,
    },
    { id: "startDate", header: "Bắt đầu", cell: ({ row }) => formatDate(row.original.startDate) },
    { id: "endDate", header: "Kết thúc", cell: ({ row }) => formatDate(row.original.endDate) },
    {
      id: "rent",
      header: "Tiền thuê/tháng",
      cell: ({ row }) => <span className="font-medium">{formatCurrency(row.original.monthlyRent)}</span>,
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "ACTIVE" ? "success" : row.original.status === "EXPIRED" ? "secondary" : "destructive"}>
          {CONTRACT_STATUS_LABELS[row.original.status]}
        </Badge>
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

  const activeCount = contracts.filter(c => c.status === "ACTIVE").length;

  return (
    <>
      <PageHeader
        title="Quản lý hợp đồng thuê phòng"
        description={`${activeCount} hợp đồng đang hiệu lực · ${contracts.length} tổng cộng`}
      />
      <DataTable columns={columns} data={contracts} emptyTitle="Chưa có hợp đồng nào" />

      {viewTarget && (
        <Dialog open={!!viewTarget} onOpenChange={() => setViewTarget(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Chi tiết hợp đồng</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              {[
                ["Sinh viên", viewTarget.student.user.name],
                ["Email", viewTarget.student.user.email],
                ["Phòng", `${viewTarget.room.code} - ${viewTarget.room.building.name}`],
                ["Ngày bắt đầu", formatDate(viewTarget.startDate)],
                ["Ngày kết thúc", formatDate(viewTarget.endDate)],
                ["Tiền thuê/tháng", formatCurrency(viewTarget.monthlyRent)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-[var(--muted-foreground)]">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm items-center">
                <span className="text-[var(--muted-foreground)]">Trạng thái</span>
                <Badge variant={viewTarget.status === "ACTIVE" ? "success" : "secondary"}>
                  {CONTRACT_STATUS_LABELS[viewTarget.status]}
                </Badge>
              </div>
            </div>
            <DialogFooter>
              {viewTarget.status === "ACTIVE" && (
                <Button variant="destructive" size="sm" onClick={() => handleEnd(viewTarget.id)} disabled={isLoading}>
                  Chấm dứt hợp đồng
                </Button>
              )}
              <Button variant="outline" onClick={() => setViewTarget(null)}>Đóng</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

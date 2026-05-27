"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BedDouble, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CONTRACT_STATUS_LABELS,
  EXTENSION_REQUEST_STATUS_LABELS,
  formatCurrency,
  formatDate,
} from "@/lib/utils";
import Link from "next/link";

interface ExtensionRow {
  id: string;
  requestedEndDate: string;
  reason: string | null;
  status: string;
  reviewNote: string | null;
  createdAt: string;
}

interface ContractRow {
  id: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  status: string;
  note: string | null;
  room: { code: string; building: { name: string } };
  extensions: ExtensionRow[];
}

export function StudentContractsClient({ contracts }: { contracts: ContractRow[] }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [extTarget, setExtTarget] = useState<ContractRow | null>(null);
  const [extForm, setExtForm] = useState({ requestedEndDate: "", reason: "" });

  const hasPendingExtension = (contract: ContractRow) =>
    contract.extensions.some((e) => e.status === "PENDING");

  const handleRequestExtension = async () => {
    if (!extTarget) return;
    if (!extForm.requestedEndDate || !extForm.reason.trim()) {
      toast.error("Vui lòng điền đầy đủ thông tin");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`/api/student/contracts/${extTarget.id}/request-extension`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(extForm),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã gửi yêu cầu gia hạn thành công. Vui lòng chờ phê duyệt.");
      setExtTarget(null);
      setExtForm({ requestedEndDate: "", reason: "" });
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Hợp đồng thuê phòng</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Lịch sử hợp đồng thuê phòng của bạn</p>
      </div>

      <div className="space-y-4">
        {contracts.map((contract) => (
          <Card key={contract.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <BedDouble className="h-5 w-5 text-[var(--primary)]" />
                  Phòng {contract.room.code} - {contract.room.building.name}
                </CardTitle>
                <Badge
                  variant={
                    contract.status === "ACTIVE"
                      ? "success"
                      : contract.status === "EXPIRED"
                      ? "secondary"
                      : contract.status === "TERMINATED"
                      ? "destructive"
                      : "outline"
                  }
                >
                  {CONTRACT_STATUS_LABELS[contract.status]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ["Ngày bắt đầu", formatDate(contract.startDate)],
                  ["Ngày kết thúc", formatDate(contract.endDate)],
                  ["Tiền thuê/tháng", formatCurrency(contract.monthlyRent)],
                  ["Tòa nhà", contract.room.building.name],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs text-[var(--muted-foreground)]">{label}</p>
                    <p className="text-sm font-medium mt-0.5">{value}</p>
                  </div>
                ))}
              </div>

              {/* Extension history */}
              {contract.extensions.length > 0 && (
                <div className="mt-4 pt-3 border-t">
                  <p className="text-xs font-medium text-[var(--muted-foreground)] mb-2">Lịch sử yêu cầu gia hạn:</p>
                  <div className="space-y-1.5">
                    {contract.extensions.map((ext) => (
                      <div key={ext.id} className="flex items-center justify-between text-sm">
                        <span className="text-[var(--muted-foreground)]">
                          Gia hạn đến {formatDate(ext.requestedEndDate)}
                          {ext.reason && ` — ${ext.reason}`}
                        </span>
                        <Badge
                          variant={
                            ext.status === "APPROVED"
                              ? "success"
                              : ext.status === "REJECTED"
                              ? "destructive"
                              : "warning"
                          }
                          className="text-xs"
                        >
                          {EXTENSION_REQUEST_STATUS_LABELS[ext.status]}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contract.status === "ACTIVE" && (
                <div className="mt-4 pt-4 border-t flex gap-2 flex-wrap">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/student/payments">Thanh toán tiền phòng</Link>
                  </Button>
                  {!hasPendingExtension(contract) && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-blue-600 border-blue-200 hover:bg-blue-50"
                      onClick={() => {
                        setExtTarget(contract);
                        setExtForm({ requestedEndDate: "", reason: "" });
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Yêu cầu gia hạn
                    </Button>
                  )}
                  {hasPendingExtension(contract) && (
                    <span className="inline-flex items-center text-xs text-amber-600 bg-amber-50 rounded px-2 py-1">
                      Đang chờ duyệt gia hạn
                    </span>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Extension Request Dialog */}
      <Dialog open={!!extTarget} onOpenChange={() => setExtTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yêu cầu gia hạn hợp đồng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="text-sm p-3 bg-slate-50 rounded-lg">
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Phòng</span>
                <span className="font-medium">{extTarget?.room.code} - {extTarget?.room.building.name}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[var(--muted-foreground)]">Ngày kết thúc hiện tại</span>
                <span className="font-medium">{formatDate(extTarget?.endDate ?? "")}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Ngày gia hạn đến *</Label>
              <Input
                type="date"
                value={extForm.requestedEndDate}
                onChange={(e) => setExtForm({ ...extForm, requestedEndDate: e.target.value })}
                min={extTarget?.endDate?.split("T")[0]}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Lý do gia hạn *</Label>
              <Textarea
                value={extForm.reason}
                onChange={(e) => setExtForm({ ...extForm, reason: e.target.value })}
                rows={3}
                placeholder="Nhập lý do bạn muốn gia hạn hợp đồng..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExtTarget(null)}>Hủy</Button>
            <Button onClick={handleRequestExtension} disabled={isLoading}>
              {isLoading ? "Đang gửi..." : "Gửi yêu cầu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

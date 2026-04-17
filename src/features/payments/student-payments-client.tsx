"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreditCard, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { PAYMENT_STATUS_LABELS, PAYMENT_METHOD_LABELS, formatCurrency, formatDateTime } from "@/lib/utils";

interface Contract {
  id: string;
  monthlyRent: number;
  room: { code: string; building: { name: string } };
}

interface PaymentRow {
  id: string;
  amount: number;
  method: string;
  status: string;
  note: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

interface StudentPaymentsClientProps {
  contracts: Contract[];
  payments: PaymentRow[];
}

export function StudentPaymentsClient({ contracts, payments }: StudentPaymentsClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    contractId: contracts[0]?.id ?? "",
    amount: contracts[0] ? String(contracts[0].monthlyRent) : "",
    method: "BANK_TRANSFER",
    note: "",
    proofImageUrl: "",
  });

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/student/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Có lỗi xảy ra");
      }
      toast.success("Đã gửi thông tin thanh toán. Vui lòng chờ xác nhận.");
      setOpen(false);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Thanh toán tiền phòng"
        description="Gửi thông tin thanh toán và xem lịch sử giao dịch"
        actions={
          contracts.length > 0 && (
            <Button onClick={() => setOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Thanh toán mới
            </Button>
          )
        }
      />

      {payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Chưa có giao dịch nào"
          description={contracts.length > 0 ? "Nhấn 'Thanh toán mới' để gửi thông tin thanh toán" : "Bạn chưa có hợp đồng thuê phòng"}
        />
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <Card key={payment.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <CreditCard className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold">{formatCurrency(payment.amount)}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {PAYMENT_METHOD_LABELS[payment.method]} · {formatDateTime(payment.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      payment.status === "CONFIRMED" ? "success" :
                      payment.status === "REJECTED" ? "destructive" : "warning"
                    }
                  >
                    {PAYMENT_STATUS_LABELS[payment.status]}
                  </Badge>
                </div>
                {payment.note && (
                  <p className="text-sm text-[var(--muted-foreground)] mt-2 pl-13">{payment.note}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Payment Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gửi thông tin thanh toán</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {contracts.length > 1 && (
              <div className="space-y-1.5">
                <Label>Hợp đồng</Label>
                <Select
                  value={form.contractId}
                  onValueChange={(v) => {
                    const c = contracts.find((c) => c.id === v);
                    setForm({ ...form, contractId: v, amount: c ? String(c.monthlyRent) : "" });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {contracts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        Phòng {c.room.code} - {c.room.building.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Số tiền (VND) *</Label>
              <Input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="Nhập số tiền"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Phương thức thanh toán *</Label>
              <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Tiền mặt</SelectItem>
                  <SelectItem value="BANK_TRANSFER">Chuyển khoản</SelectItem>
                  <SelectItem value="MOMO">MoMo</SelectItem>
                  <SelectItem value="OTHER">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Link minh chứng (ảnh/bill)</Label>
              <Input
                value={form.proofImageUrl}
                onChange={(e) => setForm({ ...form, proofImageUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Textarea
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                rows={2}
                placeholder="Ghi chú thêm..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSubmit} disabled={isLoading}>
              {isLoading ? "Đang gửi..." : "Gửi thanh toán"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

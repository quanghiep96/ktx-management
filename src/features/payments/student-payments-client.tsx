"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CreditCard, Plus, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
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
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"manual" | "payos">("manual");
  const [form, setForm] = useState({
    contractId: contracts[0]?.id ?? "",
    amount: contracts[0] ? String(contracts[0].monthlyRent) : "",
    method: "BANK_TRANSFER",
    note: "",
    proofImageUrl: "",
  });

  // Handle PayOS return status
  useEffect(() => {
    const status = searchParams.get("status");
    if (status === "success") {
      toast.success("Thanh toán PayOS thành công!");
      router.replace("/student/payments");
      router.refresh();
    } else if (status === "cancelled") {
      toast.info("Bạn đã huỷ thanh toán PayOS.");
      router.replace("/student/payments");
    } else if (status === "failed") {
      toast.error("Thanh toán PayOS thất bại.");
      router.replace("/student/payments");
    } else if (status === "error") {
      toast.error("Có lỗi xảy ra khi xử lý thanh toán.");
      router.replace("/student/payments");
    }
  }, [searchParams, router]);

  const handleManualSubmit = async () => {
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

  const handlePayOSSubmit = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/student/payments/payos/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractId: form.contractId,
          amount: Number(form.amount),
          note: form.note,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Có lỗi xảy ra");
      }
      const { checkoutUrl } = await res.json();
      window.location.href = checkoutUrl;
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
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
          description={
            contracts.length > 0
              ? "Nhấn 'Thanh toán mới' để gửi thông tin thanh toán"
              : "Bạn chưa có hợp đồng thuê phòng"
          }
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
                        {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method} ·{" "}
                        {formatDateTime(payment.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      payment.status === "CONFIRMED"
                        ? "success"
                        : payment.status === "REJECTED"
                        ? "destructive"
                        : "warning"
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
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Thanh toán tiền phòng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Method toggle */}
            <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                onClick={() => setPaymentMethod("manual")}
                className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  paymentMethod === "manual"
                    ? "bg-white shadow-sm"
                    : "text-[var(--muted-foreground)]"
                }`}
              >
                Thanh toán thủ công
              </button>
              <button
                onClick={() => setPaymentMethod("payos")}
                className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  paymentMethod === "payos"
                    ? "bg-white shadow-sm"
                    : "text-[var(--muted-foreground)]"
                }`}
              >
                PayOS
              </button>
            </div>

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

            {paymentMethod === "manual" && (
              <>
                <div className="space-y-1.5">
                  <Label>Phương thức thanh toán *</Label>
                  <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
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
              </>
            )}

            {paymentMethod === "payos" && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                <p className="font-medium mb-1">Thanh toán qua PayOS</p>
                <p className="text-xs">Bạn sẽ được chuyển đến cổng thanh toán PayOS — hỗ trợ QR VietQR, thẻ ATM, Visa/Mastercard. Hệ thống tự động ghi nhận sau khi hoàn tất.</p>
              </div>
            )}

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
            <Button variant="outline" onClick={() => setOpen(false)}>
              Hủy
            </Button>
            {paymentMethod === "manual" ? (
              <Button onClick={handleManualSubmit} disabled={isLoading}>
                {isLoading ? "Đang gửi..." : "Gửi thanh toán"}
              </Button>
            ) : (
              <Button onClick={handlePayOSSubmit} disabled={isLoading} className="gap-2">
                <ExternalLink className="h-4 w-4" />
                {isLoading ? "Đang chuyển hướng..." : "Thanh toán PayOS"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

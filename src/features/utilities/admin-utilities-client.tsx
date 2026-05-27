"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Zap, Droplets, Plus, CheckCircle2, FileText, Settings, BarChart3,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { DataTable } from "@/components/shared/data-table";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

interface RoomOption { id: string; code: string; building: { name: string } }
interface PriceRow { id: string; type: string; unitPrice: number; effectiveFrom: string }
interface ReadingRow {
  id: string; month: number; year: number;
  electricityIndex: string; waterIndex: string; recordedAt: string;
  room: { code: string; building: { name: string } };
  recordedBy: { name: string | null };
}
interface BillRow {
  id: string; month: number; year: number;
  totalElectricity: number; totalWater: number; totalAmount: number; status: string;
  room: { code: string; building: { name: string } };
}

interface AdminUtilitiesClientProps {
  rooms: RoomOption[];
  prices: PriceRow[];
  readings: ReadingRow[];
  bills: BillRow[];
  electricityPrice: PriceRow | null;
  waterPrice: PriceRow | null;
}

type Tab = "bills" | "readings" | "prices";

const MONTHS = ["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6",
  "Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];
const currentYear = new Date().getFullYear();
const YEARS = [currentYear - 1, currentYear, currentYear + 1];

export function AdminUtilitiesClient({
  rooms, prices, readings, bills, electricityPrice, waterPrice,
}: AdminUtilitiesClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("bills");
  const [isLoading, setIsLoading] = useState(false);

  // Reading dialog
  const [readingOpen, setReadingOpen] = useState(false);
  const [readingForm, setReadingForm] = useState({
    roomId: "", month: String(new Date().getMonth() + 1),
    year: String(currentYear), electricityIndex: "", waterIndex: "",
  });

  // Generate bill dialog
  const [genOpen, setGenOpen] = useState(false);
  const [genForm, setGenForm] = useState({
    roomId: "", month: String(new Date().getMonth() + 1), year: String(currentYear),
  });
  const [genResult, setGenResult] = useState<{ elecConsumption: number; waterConsumption: number; totalAmount: number } | null>(null);

  // Price dialog
  const [priceOpen, setPriceOpen] = useState(false);
  const [priceForm, setPriceForm] = useState({ type: "ELECTRICITY", unitPrice: "", effectiveFrom: "" });

  const handleSaveReading = async () => {
    if (!readingForm.roomId || !readingForm.electricityIndex || !readingForm.waterIndex) {
      toast.error("Vui lòng điền đầy đủ thông tin"); return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/utilities/readings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(readingForm),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã lưu chỉ số điện nước");
      setReadingOpen(false);
      setReadingForm({ roomId: "", month: String(new Date().getMonth() + 1), year: String(currentYear), electricityIndex: "", waterIndex: "" });
      router.refresh();
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Có lỗi xảy ra"); }
    finally { setIsLoading(false); }
  };

  const handleGenerate = async () => {
    if (!genForm.roomId) { toast.error("Vui lòng chọn phòng"); return; }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/utilities/bills/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(genForm),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const data = await res.json();
      setGenResult({ elecConsumption: data.elecConsumption, waterConsumption: data.waterConsumption, totalAmount: Number(data.bill.totalAmount) });
      toast.success("Đã tạo hóa đơn thành công");
      router.refresh();
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Có lỗi xảy ra"); }
    finally { setIsLoading(false); }
  };

  const handleMarkPaid = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/utilities/bills/${id}/mark-paid`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã cập nhật trạng thái thanh toán");
      router.refresh();
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Có lỗi xảy ra"); }
    finally { setIsLoading(false); }
  };

  const handleSavePrice = async () => {
    if (!priceForm.unitPrice || !priceForm.effectiveFrom) { toast.error("Vui lòng điền đầy đủ"); return; }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/utilities/prices", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(priceForm),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Đã cập nhật giá");
      setPriceOpen(false);
      router.refresh();
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Có lỗi xảy ra"); }
    finally { setIsLoading(false); }
  };

  const unpaidCount = bills.filter((b) => b.status === "UNPAID").length;
  const unpaidTotal = bills.filter((b) => b.status === "UNPAID").reduce((s, b) => s + Number(b.totalAmount), 0);

  const billColumns: ColumnDef<BillRow>[] = [
    {
      id: "room", header: "Phòng",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.room.code}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{row.original.room.building.name}</p>
        </div>
      ),
    },
    {
      id: "period", header: "Kỳ",
      cell: ({ row }) => <span className="font-medium">T{row.original.month}/{row.original.year}</span>,
    },
    {
      id: "electricity", header: "Tiền điện",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-yellow-500" />
          <span>{formatCurrency(row.original.totalElectricity)}</span>
        </div>
      ),
    },
    {
      id: "water", header: "Tiền nước",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Droplets className="h-3.5 w-3.5 text-blue-500" />
          <span>{formatCurrency(row.original.totalWater)}</span>
        </div>
      ),
    },
    {
      id: "total", header: "Tổng cộng",
      cell: ({ row }) => <span className="font-bold">{formatCurrency(row.original.totalAmount)}</span>,
    },
    {
      id: "status", header: "Trạng thái",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "PAID" ? "success" : "warning"}>
          {row.original.status === "PAID" ? "Đã thanh toán" : "Chưa thanh toán"}
        </Badge>
      ),
    },
    {
      id: "actions", header: "",
      cell: ({ row }) => row.original.status === "UNPAID" ? (
        <Button size="sm" variant="outline" className="h-7 text-xs gap-1"
          onClick={() => handleMarkPaid(row.original.id)} disabled={isLoading}>
          <CheckCircle2 className="h-3 w-3" /> Đã thu
        </Button>
      ) : null,
    },
  ];

  const readingColumns: ColumnDef<ReadingRow>[] = [
    {
      id: "room", header: "Phòng",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.room.code}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{row.original.room.building.name}</p>
        </div>
      ),
    },
    {
      id: "period", header: "Kỳ",
      cell: ({ row }) => <span className="font-medium">T{row.original.month}/{row.original.year}</span>,
    },
    {
      id: "electricity", header: "Chỉ số điện (kWh)",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-yellow-500" />
          <span className="font-mono">{row.original.electricityIndex}</span>
        </div>
      ),
    },
    {
      id: "water", header: "Chỉ số nước (m³)",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Droplets className="h-3.5 w-3.5 text-blue-500" />
          <span className="font-mono">{row.original.waterIndex}</span>
        </div>
      ),
    },
    {
      id: "recordedAt", header: "Ngày ghi",
      cell: ({ row }) => (
        <div>
          <p className="text-sm">{formatDate(row.original.recordedAt)}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{row.original.recordedBy.name}</p>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý dịch vụ điện nước"
        description="Ghi chỉ số, tạo hóa đơn và theo dõi thanh toán"
        actions={
          <div className="flex gap-2">
            {tab === "readings" && (
              <Button onClick={() => setReadingOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" /> Ghi chỉ số
              </Button>
            )}
            {tab === "bills" && (
              <Button onClick={() => { setGenOpen(true); setGenResult(null); }} className="gap-2">
                <FileText className="h-4 w-4" /> Tạo hóa đơn
              </Button>
            )}
            {tab === "prices" && (
              <Button onClick={() => setPriceOpen(true)} className="gap-2">
                <Settings className="h-4 w-4" /> Cập nhật giá
              </Button>
            )}
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-yellow-100 flex items-center justify-center shrink-0">
              <Zap className="h-5 w-5 text-yellow-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--muted-foreground)]">Giá điện</p>
              <p className="font-bold text-sm truncate">
                {electricityPrice ? formatCurrency(electricityPrice.unitPrice) + "/kWh" : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
              <Droplets className="h-5 w-5 text-blue-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--muted-foreground)]">Giá nước</p>
              <p className="font-bold text-sm truncate">
                {waterPrice ? formatCurrency(waterPrice.unitPrice) + "/m³" : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center shrink-0">
              <BarChart3 className="h-5 w-5 text-red-500" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--muted-foreground)]">Chưa thanh toán</p>
              <p className="font-bold text-sm">{unpaidCount} hóa đơn</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5 text-orange-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--muted-foreground)]">Tổng nợ</p>
              <p className="font-bold text-sm truncate">{formatCurrency(unpaidTotal)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit mb-4">
        {(["bills", "readings", "prices"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              tab === t ? "bg-white shadow-sm text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
            }`}>
            {t === "bills" ? `Hóa đơn (${bills.length})` : t === "readings" ? `Chỉ số (${readings.length})` : "Giá điện nước"}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === "bills" && (
        <DataTable columns={billColumns} data={bills}
          emptyTitle="Chưa có hóa đơn nào"
          emptyDescription="Nhấn 'Tạo hóa đơn' để tạo hóa đơn từ chỉ số đã ghi"
        />
      )}

      {tab === "readings" && (
        <DataTable columns={readingColumns} data={readings}
          emptyTitle="Chưa có chỉ số nào"
          emptyDescription="Nhấn 'Ghi chỉ số' để thêm chỉ số điện nước cho phòng"
        />
      )}

      {tab === "prices" && (
        <div className="space-y-4">
          {prices.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-[var(--muted-foreground)]">
                Chưa có bảng giá nào. Nhấn "Cập nhật giá" để thêm mới.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {prices.map((p) => (
                <Card key={p.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${p.type === "ELECTRICITY" ? "bg-yellow-100" : "bg-blue-100"}`}>
                        {p.type === "ELECTRICITY"
                          ? <Zap className="h-4.5 w-4.5 text-yellow-600" />
                          : <Droplets className="h-4.5 w-4.5 text-blue-600" />
                        }
                      </div>
                      <div>
                        <p className="font-medium text-sm">{p.type === "ELECTRICITY" ? "Điện" : "Nước"}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">Hiệu lực từ {formatDate(p.effectiveFrom)}</p>
                      </div>
                    </div>
                    <p className="font-bold">{formatCurrency(p.unitPrice)}/{p.type === "ELECTRICITY" ? "kWh" : "m³"}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Record Reading Dialog */}
      <Dialog open={readingOpen} onOpenChange={setReadingOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Ghi chỉ số điện nước</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Phòng *</Label>
              <Select value={readingForm.roomId} onValueChange={(v) => setReadingForm({ ...readingForm, roomId: v })}>
                <SelectTrigger><SelectValue placeholder="Chọn phòng..." /></SelectTrigger>
                <SelectContent>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.code} — {r.building.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Tháng *</Label>
                <Select value={readingForm.month} onValueChange={(v) => setReadingForm({ ...readingForm, month: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m, i) => <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Năm *</Label>
                <Select value={readingForm.year} onValueChange={(v) => setReadingForm({ ...readingForm, year: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-yellow-500" /> Chỉ số điện (kWh) *
                </Label>
                <Input type="number" value={readingForm.electricityIndex}
                  onChange={(e) => setReadingForm({ ...readingForm, electricityIndex: e.target.value })}
                  placeholder="0.00" step="0.01" />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Droplets className="h-3.5 w-3.5 text-blue-500" /> Chỉ số nước (m³) *
                </Label>
                <Input type="number" value={readingForm.waterIndex}
                  onChange={(e) => setReadingForm({ ...readingForm, waterIndex: e.target.value })}
                  placeholder="0.00" step="0.01" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReadingOpen(false)}>Hủy</Button>
            <Button onClick={handleSaveReading} disabled={isLoading}>
              {isLoading ? "Đang lưu..." : "Lưu chỉ số"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Bill Dialog */}
      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tạo hóa đơn điện nước</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {!genResult ? (
              <>
                <div className="space-y-1.5">
                  <Label>Phòng *</Label>
                  <Select value={genForm.roomId} onValueChange={(v) => setGenForm({ ...genForm, roomId: v })}>
                    <SelectTrigger><SelectValue placeholder="Chọn phòng..." /></SelectTrigger>
                    <SelectContent>
                      {rooms.map((r) => (
                        <SelectItem key={r.id} value={r.id}>{r.code} — {r.building.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Tháng *</Label>
                    <Select value={genForm.month} onValueChange={(v) => setGenForm({ ...genForm, month: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {MONTHS.map((m, i) => <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Năm *</Label>
                    <Select value={genForm.year} onValueChange={(v) => setGenForm({ ...genForm, year: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] bg-slate-50 p-2 rounded">
                  Hệ thống sẽ tính mức tiêu thụ dựa trên chênh lệch chỉ số tháng này và tháng trước, nhân với đơn giá hiện hành.
                </p>
              </>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-green-50 border border-green-200 p-4 space-y-3">
                  <p className="font-semibold text-green-800 text-sm">Hóa đơn đã được tạo thành công</p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-yellow-500" />
                      <div>
                        <p className="text-[var(--muted-foreground)] text-xs">Điện tiêu thụ</p>
                        <p className="font-semibold">{genResult.elecConsumption.toFixed(1)} kWh</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Droplets className="h-4 w-4 text-blue-500" />
                      <div>
                        <p className="text-[var(--muted-foreground)] text-xs">Nước tiêu thụ</p>
                        <p className="font-semibold">{genResult.waterConsumption.toFixed(1)} m³</p>
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-green-200 flex justify-between items-center">
                    <p className="text-sm text-green-800">Tổng hóa đơn</p>
                    <p className="text-lg font-bold text-green-800">{formatCurrency(genResult.totalAmount)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            {!genResult ? (
              <>
                <Button variant="outline" onClick={() => setGenOpen(false)}>Hủy</Button>
                <Button onClick={handleGenerate} disabled={isLoading}>
                  {isLoading ? "Đang tạo..." : "Tạo hóa đơn"}
                </Button>
              </>
            ) : (
              <Button onClick={() => { setGenOpen(false); setGenResult(null); }}>Đóng</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Price Update Dialog */}
      <Dialog open={priceOpen} onOpenChange={setPriceOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cập nhật đơn giá điện/nước</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Loại dịch vụ *</Label>
              <Select value={priceForm.type} onValueChange={(v) => setPriceForm({ ...priceForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ELECTRICITY">Điện (VND/kWh)</SelectItem>
                  <SelectItem value="WATER">Nước (VND/m³)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Đơn giá (VND) *</Label>
              <Input type="number" value={priceForm.unitPrice}
                onChange={(e) => setPriceForm({ ...priceForm, unitPrice: e.target.value })}
                placeholder={priceForm.type === "ELECTRICITY" ? "VD: 3500 (VND/kWh)" : "VD: 15000 (VND/m³)"} />
            </div>
            <div className="space-y-1.5">
              <Label>Hiệu lực từ ngày *</Label>
              <Input type="date" value={priceForm.effectiveFrom}
                onChange={(e) => setPriceForm({ ...priceForm, effectiveFrom: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPriceOpen(false)}>Hủy</Button>
            <Button onClick={handleSavePrice} disabled={isLoading}>
              {isLoading ? "Đang lưu..." : "Cập nhật giá"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

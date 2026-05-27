"use client";

import { Zap, Droplets, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatCurrency } from "@/lib/utils";

interface BillRow {
  id: string;
  month: number;
  year: number;
  totalElectricity: number;
  totalWater: number;
  totalAmount: number;
  status: string;
}

interface ReadingRow {
  id: string;
  month: number;
  year: number;
  electricityIndex: string;
  waterIndex: string;
}

interface StudentUtilitiesClientProps {
  roomCode: string;
  buildingName: string;
  bills: BillRow[];
  readings: ReadingRow[];
  electricityPrice: number | null;
  waterPrice: number | null;
}

function getTrend(current: number, previous: number | undefined) {
  if (previous === undefined) return null;
  if (current > previous * 1.1) return "up";
  if (current < previous * 0.9) return "down";
  return "same";
}

function TrendIcon({ trend }: { trend: "up" | "down" | "same" | null }) {
  if (!trend) return null;
  if (trend === "up") return <TrendingUp className="h-3.5 w-3.5 text-red-500" />;
  if (trend === "down") return <TrendingDown className="h-3.5 w-3.5 text-green-500" />;
  return <Minus className="h-3.5 w-3.5 text-slate-400" />;
}

export function StudentUtilitiesClient({
  roomCode, buildingName, bills, readings, electricityPrice, waterPrice,
}: StudentUtilitiesClientProps) {
  if (bills.length === 0) {
    return (
      <EmptyState
        icon={Zap}
        title="Chưa có hóa đơn điện nước"
        description="Hóa đơn điện nước của phòng bạn sẽ xuất hiện tại đây sau khi được cập nhật hàng tháng"
      />
    );
  }

  const unpaidBills = bills.filter((b) => b.status === "UNPAID");
  const totalUnpaid = unpaidBills.reduce((s, b) => s + Number(b.totalAmount), 0);

  const readingMap = new Map<string, ReadingRow>();
  for (const r of readings) {
    readingMap.set(`${r.month}-${r.year}`, r);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Phí dịch vụ điện nước</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
          Phòng {roomCode} · {buildingName}
        </p>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className={unpaidBills.length > 0 ? "border-red-200 bg-red-50" : ""}>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--muted-foreground)]">Hóa đơn chưa trả</p>
            <p className={`text-2xl font-bold mt-1 ${unpaidBills.length > 0 ? "text-red-600" : "text-green-600"}`}>
              {unpaidBills.length}
            </p>
            {unpaidBills.length > 0 && (
              <p className="text-xs text-red-600 mt-0.5 font-medium">{formatCurrency(totalUnpaid)}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--muted-foreground)]">Tổng hóa đơn</p>
            <p className="text-2xl font-bold mt-1">{bills.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--muted-foreground)]">Giá điện</p>
            <p className="text-sm font-bold mt-1 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-yellow-500" />
              {electricityPrice ? formatCurrency(electricityPrice) + "/kWh" : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--muted-foreground)]">Giá nước</p>
            <p className="text-sm font-bold mt-1 flex items-center gap-1">
              <Droplets className="h-3.5 w-3.5 text-blue-500" />
              {waterPrice ? formatCurrency(waterPrice) + "/m³" : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly bills */}
      <div className="space-y-3">
        {bills.map((bill, idx) => {
          const prevBill = bills[idx + 1];
          const reading = readingMap.get(`${bill.month}-${bill.year}`);
          const prevReading = prevBill ? readingMap.get(`${prevBill.month}-${prevBill.year}`) : undefined;

          const elecConsumption = reading && prevReading
            ? Math.max(0, Number(reading.electricityIndex) - Number(prevReading.electricityIndex))
            : null;
          const waterConsumption = reading && prevReading
            ? Math.max(0, Number(reading.waterIndex) - Number(prevReading.waterIndex))
            : null;

          const elecTrend = prevBill ? getTrend(Number(bill.totalElectricity), Number(prevBill.totalElectricity)) : null;
          const waterTrend = prevBill ? getTrend(Number(bill.totalWater), Number(prevBill.totalWater)) : null;

          const isPaid = bill.status === "PAID";

          return (
            <Card key={bill.id} className={!isPaid ? "border-amber-200" : ""}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">
                    Tháng {bill.month}/{bill.year}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">{formatCurrency(bill.totalAmount)}</span>
                    <Badge variant={isPaid ? "success" : "warning"}>
                      {isPaid ? "Đã thanh toán" : "Chưa thanh toán"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-4">
                  {/* Electricity */}
                  <div className="rounded-lg bg-yellow-50 border border-yellow-100 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5 text-yellow-700 font-medium text-sm">
                        <Zap className="h-4 w-4" />
                        Điện
                      </div>
                      <TrendIcon trend={elecTrend} />
                    </div>
                    <p className="text-xl font-bold text-yellow-800">{formatCurrency(bill.totalElectricity)}</p>
                    {elecConsumption !== null && (
                      <p className="text-xs text-yellow-600 mt-1">{elecConsumption.toFixed(1)} kWh tiêu thụ</p>
                    )}
                    {reading && (
                      <p className="text-xs text-yellow-500 mt-0.5">Chỉ số: {reading.electricityIndex} kWh</p>
                    )}
                  </div>

                  {/* Water */}
                  <div className="rounded-lg bg-blue-50 border border-blue-100 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5 text-blue-700 font-medium text-sm">
                        <Droplets className="h-4 w-4" />
                        Nước
                      </div>
                      <TrendIcon trend={waterTrend} />
                    </div>
                    <p className="text-xl font-bold text-blue-800">{formatCurrency(bill.totalWater)}</p>
                    {waterConsumption !== null && (
                      <p className="text-xs text-blue-600 mt-1">{waterConsumption.toFixed(1)} m³ tiêu thụ</p>
                    )}
                    {reading && (
                      <p className="text-xs text-blue-500 mt-0.5">Chỉ số: {reading.waterIndex} m³</p>
                    )}
                  </div>
                </div>

                {/* Usage bar */}
                {(elecConsumption !== null || waterConsumption !== null) && (
                  <div className="mt-3 pt-3 border-t flex gap-4 text-xs text-[var(--muted-foreground)]">
                    {elecConsumption !== null && (
                      <span className="flex items-center gap-1">
                        <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
                        {elecConsumption.toFixed(1)} kWh điện
                      </span>
                    )}
                    {waterConsumption !== null && (
                      <span className="flex items-center gap-1">
                        <span className="inline-block h-2 w-2 rounded-full bg-blue-400" />
                        {waterConsumption.toFixed(1)} m³ nước
                      </span>
                    )}
                    {prevBill && elecTrend === "up" && (
                      <span className="text-red-500 ml-auto">↑ Tăng so với tháng trước</span>
                    )}
                    {prevBill && elecTrend === "down" && (
                      <span className="text-green-500 ml-auto">↓ Giảm so với tháng trước</span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

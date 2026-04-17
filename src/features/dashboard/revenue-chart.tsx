"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface RevenueChartProps {
  data: Array<{ month: string; revenue: number }>;
}

const formatVND = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    notation: "compact",
    compactDisplay: "short",
  }).format(value) + "đ";

export function RevenueChart({ data }: RevenueChartProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#DBE4F0" />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 12, fill: "#475569" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tickFormatter={formatVND}
          tick={{ fontSize: 11, fill: "#475569" }}
          tickLine={false}
          axisLine={false}
          width={70}
        />
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(value))
          }
          contentStyle={{
            borderRadius: "8px",
            border: "1px solid #DBE4F0",
            fontSize: "13px",
          }}
        />
        <Bar dataKey="revenue" fill="#2563EB" radius={[4, 4, 0, 0]} name="Doanh thu" />
      </BarChart>
    </ResponsiveContainer>
  );
}

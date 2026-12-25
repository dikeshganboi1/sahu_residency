"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CashFlowChartPoint } from "../admin-queries";

export function CashFlowChart({ data }: { data: CashFlowChartPoint[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "#475569" }}
            axisLine={{ stroke: "#E2E8F0" }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#475569" }}
            axisLine={{ stroke: "#E2E8F0" }}
          />
          <Tooltip
            formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`]}
          />
          <Legend />
          <Bar
            dataKey="collectedRupees"
            name="Collected Rent (₹)"
            fill="#16A34A"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="expensesRupees"
            name="Expenses (₹)"
            fill="#DC2626"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

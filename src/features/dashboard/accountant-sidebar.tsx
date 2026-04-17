"use client";

import {
  LayoutDashboard,
  CreditCard,
  ClipboardList,
  RotateCcw,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  BedDouble,
} from "lucide-react";
import { SidebarNav, type NavGroup } from "@/components/shared/sidebar-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@prisma/client";

interface AccountantSidebarProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
    role: UserRole;
  };
}

const navGroups: NavGroup[] = [
  {
    items: [
      { label: "Tổng quan", href: "/accountant/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Tài chính",
    items: [
      { label: "Xác nhận thanh toán", href: "/accountant/payments", icon: CreditCard },
      { label: "Quản lý công nợ", href: "/accountant/debts", icon: ClipboardList },
      { label: "Hoàn tiền", href: "/accountant/refunds", icon: RotateCcw },
    ],
  },
  {
    title: "Báo cáo",
    items: [
      { label: "Báo cáo doanh thu", href: "/accountant/reports", icon: BarChart3 },
    ],
  },
];

export default function AccountantSidebar({ user }: AccountantSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className={cn(
        "relative flex flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)] transition-all duration-300 shrink-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-700">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]">
          <BedDouble className="h-5 w-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-bold text-white leading-tight">KTX Management</p>
            <p className="text-xs text-slate-400">Kế toán</p>
          </div>
        )}
      </div>

      {!collapsed && <SidebarNav groups={navGroups} />}

      <div className="border-t border-slate-700 p-3">
        {!collapsed && (
          <div className="flex items-center gap-2 mb-2 px-1">
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarImage src={user.image ?? undefined} />
              <AvatarFallback className="text-xs bg-slate-600">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="overflow-hidden flex-1">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex w-full items-center justify-center gap-2 rounded-lg p-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed && "Thu gọn"}
        </button>
      </div>
    </div>
  );
}

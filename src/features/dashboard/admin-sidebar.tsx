"use client";

import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Building2,
  BedDouble,
  ClipboardList,
  FileText,
  CreditCard,
  Zap,
  AlertTriangle,
  BarChart3,
  Settings,
  CalendarDays,
  UserCheck,
  DoorOpen,
  ScrollText,
  Shield,
  Bell,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { SidebarNav, type NavGroup } from "@/components/shared/sidebar-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@prisma/client";

interface AdminSidebarProps {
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
      { label: "Tổng quan", href: "/admin/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Quản lý dữ liệu",
    items: [
      { label: "Học kỳ", href: "/admin/semesters", icon: CalendarDays },
      { label: "Tòa nhà", href: "/admin/buildings", icon: Building2 },
      { label: "Phòng ở", href: "/admin/rooms", icon: BedDouble },
      { label: "Nhóm ưu tiên", href: "/admin/priority-groups", icon: Shield },
      { label: "Thời hạn thuê", href: "/admin/rental-terms", icon: ScrollText },
      { label: "Đợt đăng ký", href: "/admin/registration-periods", icon: CalendarDays },
    ],
  },
  {
    title: "Sinh viên & Phòng",
    items: [
      { label: "Sinh viên", href: "/admin/students", icon: Users },
      { label: "Xếp phòng", href: "/admin/room-assignments", icon: DoorOpen },
      { label: "Duyệt đăng ký", href: "/admin/registrations", icon: UserCheck },
      { label: "Hợp đồng", href: "/admin/contracts", icon: FileText },
    ],
  },
  {
    title: "Tài chính",
    items: [
      { label: "Thanh toán", href: "/admin/payments", icon: CreditCard },
      { label: "Công nợ", href: "/admin/debts", icon: ClipboardList },
    ],
  },
  {
    title: "Dịch vụ & Vi phạm",
    items: [
      { label: "Dịch vụ điện nước", href: "/admin/utilities", icon: Zap },
      { label: "Vi phạm", href: "/admin/violations", icon: AlertTriangle },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      { label: "Thông báo", href: "/admin/notifications", icon: Bell },
      { label: "Báo cáo", href: "/admin/reports", icon: BarChart3 },
      { label: "Tài khoản", href: "/admin/accounts", icon: Users },
      { label: "Nhật ký hệ thống", href: "/admin/audit-logs", icon: ScrollText },
    ],
  },
];

export default function AdminSidebar({ user }: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className={cn(
        "relative flex flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)] transition-all duration-300 shrink-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-700">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]">
          <BedDouble className="h-5 w-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-bold text-white leading-tight">KTX Management</p>
            <p className="text-xs text-slate-400">Quản trị viên</p>
          </div>
        )}
      </div>

      {!collapsed && <SidebarNav groups={navGroups} />}

      {/* Bottom: user + collapse */}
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

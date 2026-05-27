"use client";

import {
  LayoutDashboard,
  User,
  BedDouble,
  ClipboardList,
  FileText,
  CreditCard,
  Zap,
  Bell,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { SidebarNav, type NavGroup } from "@/components/shared/sidebar-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@prisma/client";

interface StudentSidebarProps {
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
      { label: "Tổng quan", href: "/student/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Hồ sơ & Phòng",
    items: [
      { label: "Hồ sơ cá nhân", href: "/student/profile", icon: User },
      { label: "Diện ưu tiên", href: "/student/priority-application", icon: ShieldCheck },
      { label: "Danh sách phòng", href: "/student/rooms", icon: BedDouble },
      { label: "Đăng ký phòng", href: "/student/registrations", icon: ClipboardList },
    ],
  },
  {
    title: "Hợp đồng & Thanh toán",
    items: [
      { label: "Hợp đồng thuê", href: "/student/contracts", icon: FileText },
      { label: "Thanh toán", href: "/student/payments", icon: CreditCard },
    ],
  },
  {
    title: "Dịch vụ",
    items: [
      { label: "Điện nước", href: "/student/utilities", icon: Zap },
    ],
  },
  {
    title: "Thông tin",
    items: [
      { label: "Thông báo", href: "/student/notifications", icon: Bell },
      { label: "Vi phạm", href: "/student/violations", icon: AlertTriangle },
    ],
  },
];

export default function StudentSidebar({ user }: StudentSidebarProps) {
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
            <p className="text-xs text-slate-400">Sinh viên</p>
          </div>
        )}
      </div>

      {!collapsed && <SidebarNav groups={navGroups} />}

      {/* Bottom */}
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

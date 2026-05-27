import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string | bigint | { toNumber(): number }): string {
  const num = typeof amount === "object" && "toNumber" in amount
    ? amount.toNumber()
    : Number(amount);
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(num);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(date));
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(date));
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export const GENDER_LABELS: Record<string, string> = {
  MALE: "Nam",
  FEMALE: "Nữ",
  OTHER: "Khác",
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Quản trị viên",
  ACCOUNTANT: "Kế toán",
  STUDENT: "Sinh viên",
};

export const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Hoạt động",
  INACTIVE: "Không hoạt động",
  LOCKED: "Đã khóa",
};

export const ROOM_STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Còn chỗ",
  FULL: "Đầy",
  UNDER_MAINTENANCE: "Đang bảo trì",
  CLOSED: "Đóng cửa",
};

export const REGISTRATION_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Từ chối",
  CANCELLED: "Đã hủy",
};

export const CONTRACT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Đang hiệu lực",
  EXPIRED: "Hết hạn",
  TERMINATED: "Đã chấm dứt",
  CANCELLED: "Đã hủy",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  REJECTED: "Từ chối",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Tiền mặt",
  BANK_TRANSFER: "Chuyển khoản",
  MOMO: "MoMo",
  PAYOS: "PayOS",
  OTHER: "Khác",
};

export const EXTENSION_REQUEST_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Từ chối",
};

export const DEBT_STATUS_LABELS: Record<string, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  WAIVED: "Đã miễn",
};

export const VIOLATION_LEVEL_LABELS: Record<string, string> = {
  WARNING: "Cảnh cáo",
  MINOR: "Nhẹ",
  MAJOR: "Nặng",
  SEVERE: "Nghiêm trọng",
};

export const BUILDING_GENDER_POLICY_LABELS: Record<string, string> = {
  MALE_ONLY: "Nam",
  FEMALE_ONLY: "Nữ",
  MIXED: "Hỗn hợp",
};

export const SEMESTER_STATUS_LABELS: Record<string, string> = {
  UPCOMING: "Sắp tới",
  ACTIVE: "Đang diễn ra",
  CLOSED: "Đã kết thúc",
};

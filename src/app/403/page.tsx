import Link from "next/link";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-red-100 mb-6">
          <ShieldX className="h-10 w-10 text-red-600" />
        </div>
        <h1 className="text-4xl font-bold text-[var(--foreground)] mb-2">403</h1>
        <h2 className="text-xl font-semibold text-[var(--foreground)] mb-3">Không có quyền truy cập</h2>
        <p className="text-[var(--muted-foreground)] mb-8">
          Bạn không có quyền truy cập trang này. Vui lòng liên hệ quản trị viên nếu bạn cho rằng đây là lỗi.
        </p>
        <div className="flex gap-3 justify-center">
          <Button asChild variant="outline">
            <Link href="/">Về trang chủ</Link>
          </Button>
          <Button asChild>
            <Link href="/login">Đăng nhập lại</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

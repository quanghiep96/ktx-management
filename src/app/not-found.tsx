import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 mb-6">
          <SearchX className="h-10 w-10 text-blue-600" />
        </div>
        <h1 className="text-4xl font-bold text-[var(--foreground)] mb-2">404</h1>
        <h2 className="text-xl font-semibold text-[var(--foreground)] mb-3">Trang không tìm thấy</h2>
        <p className="text-[var(--muted-foreground)] mb-8">
          Trang bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.
        </p>
        <Button asChild>
          <Link href="/">Về trang chủ</Link>
        </Button>
      </div>
    </div>
  );
}

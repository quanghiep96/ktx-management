import Link from "next/link";
import { BedDouble, Shield, Users, BarChart3, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getDefaultRedirect } from "@/lib/permissions";
import type { UserRole } from "@prisma/client";

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) {
    redirect(getDefaultRedirect(session.user.role as UserRole));
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
              <BedDouble className="h-5 w-5 text-white" />
            </div>
            <span className="text-white font-bold text-lg">KTX Management</span>
          </div>
          <Button asChild size="sm">
            <Link href="/login">Đăng nhập</Link>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-1.5 text-sm text-blue-300 mb-8">
          <CheckCircle2 className="h-4 w-4" />
          Hệ thống quản lý KTX hiện đại
        </div>
        <h1 className="text-5xl sm:text-6xl font-bold text-white mb-6 leading-tight">
          Quản lý Ký túc xá
          <span className="block text-blue-400">Thông minh & Hiệu quả</span>
        </h1>
        <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-10">
          Hệ thống quản lý toàn diện cho ký túc xá sinh viên — từ đăng ký phòng, hợp đồng thuê, thanh toán đến báo cáo thống kê.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="gap-2">
            <Link href="/login">
              Đăng nhập ngay <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10">
            <Link href="#features">Xem tính năng</Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">Tính năng nổi bật</h2>
        <p className="text-slate-400 text-center mb-12">Đầy đủ công cụ quản lý cho mọi bên liên quan</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: BedDouble,
              title: "Quản lý Phòng",
              desc: "Theo dõi trạng thái phòng, sức chứa, và xếp phòng tự động hoặc thủ công",
              color: "from-blue-500 to-blue-700",
            },
            {
              icon: Users,
              title: "Quản lý Sinh viên",
              desc: "Hồ sơ đầy đủ, đăng ký phòng, hợp đồng thuê và theo dõi vi phạm",
              color: "from-green-500 to-green-700",
            },
            {
              icon: Shield,
              title: "Phân quyền RBAC",
              desc: "Phân quyền chi tiết theo vai trò: Admin, Kế toán, Sinh viên",
              color: "from-purple-500 to-purple-700",
            },
            {
              icon: BarChart3,
              title: "Báo cáo & Thống kê",
              desc: "Biểu đồ doanh thu, tỷ lệ lấp đầy, thống kê sinh viên theo nhiều chiều",
              color: "from-orange-500 to-orange-700",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 hover:bg-white/10 transition-colors"
            >
              <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.color} mb-4`}>
                <feature.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">{feature.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-12">Dành cho mọi vai trò</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              role: "Sinh viên",
              items: ["Đăng ký phòng online", "Xem hợp đồng thuê", "Thanh toán & tra cứu lịch sử", "Xem điện nước", "Nhận thông báo"],
              color: "border-blue-500/50 bg-blue-500/10",
            },
            {
              role: "Quản trị viên",
              desc: "Toàn quyền",
              items: ["Quản lý tòa nhà, phòng", "Duyệt đăng ký", "Tạo hợp đồng", "Quản lý vi phạm", "Xem báo cáo đầy đủ"],
              color: "border-purple-500/50 bg-purple-500/10",
            },
            {
              role: "Kế toán",
              items: ["Xác nhận thanh toán", "Quản lý công nợ", "Xử lý hoàn tiền", "Báo cáo tài chính"],
              color: "border-green-500/50 bg-green-500/10",
            },
          ].map((item) => (
            <div key={item.role} className={`rounded-2xl border ${item.color} p-6`}>
              <h3 className="text-white font-bold text-xl mb-4">{item.role}</h3>
              <ul className="space-y-2">
                {item.items.map((feat) => (
                  <li key={feat} className="flex items-center gap-2 text-slate-300 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 text-center text-slate-500 text-sm">
        <p>© 2024 KTX Management System. Được xây dựng với Next.js + Prisma + PostgreSQL.</p>
      </footer>
    </div>
  );
}

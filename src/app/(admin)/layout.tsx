import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import AdminSidebar from "@/features/dashboard/admin-sidebar";
import { Toaster } from "sonner";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("ADMIN").catch(() => null);
  if (!user) redirect("/login");

  return (
    <div className="flex h-screen bg-[var(--background)] overflow-hidden">
      <AdminSidebar user={user} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
      <Toaster richColors position="top-right" />
    </div>
  );
}

import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import StudentSidebar from "@/features/dashboard/student-sidebar";
import { Toaster } from "sonner";
import { db } from "@/lib/db";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("STUDENT").catch(() => null);
  if (!user) redirect("/login");

  // Check onboarding
  const profile = await db.studentProfile.findUnique({
    where: { userId: user.id },
  });

  // If no profile or onboarding not done, redirect to onboarding
  if (!profile?.onboardingDone) {
    redirect("/onboarding");
  }

  return (
    <div className="flex h-screen bg-[var(--background)] overflow-hidden">
      <StudentSidebar user={user} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
      <Toaster richColors position="top-right" />
    </div>
  );
}

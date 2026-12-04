import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { WorkspaceHeader } from "@/components/workspace-header";
import { getSession } from "@/lib/session";
import { WorkspaceSkeleton } from "@/components/workspace-skeleton";
import { prisma } from "@/lib/prisma";

export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen bg-background">
      <Suspense fallback={<aside className="hidden w-[248px] border-e bg-card/70 lg:block" />}>
        <AppSidebar />
      </Suspense>
      <Suspense fallback={<WorkspaceSkeleton />}>
        <AuthenticatedWorkspace>{children}</AuthenticatedWorkspace>
      </Suspense>
    </div>
  );
}

async function AuthenticatedWorkspace({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const profile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { onboardingCompleted: true },
  });
  if (!profile) redirect("/login");
  if (!profile.onboardingCompleted) redirect("/onboarding");

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <WorkspaceHeader name={session.user.name} email={session.user.email} />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-7 sm:px-7 sm:py-9">
        {children}
      </main>
    </div>
  );
}

import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { profileResponseSelect, serializeStudentProfile } from "@/lib/profile";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const params = await searchParams;
  const profile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: profileResponseSelect,
  });
  if (!profile) redirect("/login");
  const restart = params.edit === "1";
  if (profile.onboardingCompleted && !restart) redirect("/dashboard");

  return (
    <OnboardingWizard
      name={session.user.name}
      profile={serializeStudentProfile(profile)}
      restart={restart}
    />
  );
}

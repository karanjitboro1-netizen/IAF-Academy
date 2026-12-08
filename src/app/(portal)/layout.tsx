import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const setting = await prisma.siteSetting.findUnique({
    where: { id: "default" },
  });

  return (
    <AppShell role={session.role} cadetName={setting?.cadetName || "Cadet"}>
      {children}
    </AppShell>
  );
}

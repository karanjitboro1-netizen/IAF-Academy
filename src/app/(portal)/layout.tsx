import { redirect } from "next/navigation";
import { getDefaultSiteSetting } from "@/lib/accounts";
import { getServerSession } from "@/lib/auth";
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

  let displayName = session.displayName;
  if (session.role === "CADET" && session.userId === "cadet-primary") {
    const setting = await getDefaultSiteSetting();
    displayName = setting?.cadetName || session.displayName;
  }

  return (
    <AppShell role={session.role} cadetName={displayName}>
      {children}
    </AppShell>
  );
}

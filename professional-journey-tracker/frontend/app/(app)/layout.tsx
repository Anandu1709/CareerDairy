import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { DesktopUserMenu } from "@/components/layout/desktop-user-menu";
import { PwaInstallPrompt } from "@/components/pwa/install-prompt";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar — server component wrapping client nav */}
      <Sidebar userMenu={<DesktopUserMenu />} />

      {/* Main content area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile top header */}
        <Header />

        {/* Page content */}
        <main className="flex-1 px-4 py-6 md:px-8 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <MobileNav />

      {/* PWA install banner */}
      <PwaInstallPrompt />
    </div>
  );
}

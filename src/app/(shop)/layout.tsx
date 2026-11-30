import { Suspense } from "react";
import { AppHeader, AppHeaderFallback } from "@/components/app-header";
import { BottomNav, BottomNavFallback } from "@/components/bottom-nav";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { InstallDialog } from "@/components/install-app";
import { WhatsAppButton } from "@/components/whatsapp-button";

/** Customer app shell (installable PWA). The admin panel has its own layout. */
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<AppHeaderFallback />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto max-w-3xl px-4 pt-4 pb-40">{children}</main>
      <Suspense fallback={<BottomNavFallback />}>
        <BottomNav />
      </Suspense>
      <Suspense fallback={null}>
        <WhatsAppButton />
      </Suspense>
      <ServiceWorkerRegister />
      <InstallDialog />
    </>
  );
}

import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { StoreFooter } from "@/components/layout/store-footer";
import { StoreHeader } from "@/components/layout/store-header";
import { AuthRequiredProvider } from "@/components/auth/auth-required-provider";
import { StoreLoadingScreen } from "@/components/layout/store-loading-screen";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <AuthRequiredProvider>
      <div className="flex min-h-screen flex-col">
        <StoreLoadingScreen />
        <AnnouncementBar />
        <StoreHeader />
        {children}
        <StoreFooter />
      </div>
    </AuthRequiredProvider>
  );
}

import Link from "next/link";
import { CircleHelp } from "lucide-react";
import { getStoreSettings } from "@/lib/catalog";
import { InstallButton } from "@/components/install-app";

export async function AppHeader() {
  const settings = await getStoreSettings();
  return (
    <header className="sticky top-0 z-30 border-b bg-primary text-primary-foreground">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4">
        <Link href="/" className="min-w-0 flex-1 truncate text-xl font-bold">
          {settings.store_name}
        </Link>
        <InstallButton />
        <Link
          href="/help"
          aria-label="Help"
          className="-mr-2 flex h-11 min-w-11 justify-center shrink-0 items-center gap-1.5 rounded-lg px-2 text-base font-medium active:bg-white/15"
        >
          <CircleHelp className="size-5" />
          <span className="max-[400px]:sr-only">Help</span>
        </Link>
      </div>
    </header>
  );
}

export function AppHeaderFallback() {
  return <header className="sticky top-0 z-30 h-14 border-b bg-primary" />;
}

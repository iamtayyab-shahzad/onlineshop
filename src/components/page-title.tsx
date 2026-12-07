import { ChevronLeft, House } from "lucide-react";
import { BackLink } from "@/components/back-link";

export function PageTitle({
  title,
  subtitle,
  backHref,
  backLabel = "Back",
}: {
  title: string;
  subtitle?: string | null;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <>
      {backHref && (
        // Sticks just under the app header, so the customer never has to scroll up to go back.
        <BackLink
          href={backHref}
          className="sticky top-16 z-20 mb-3 inline-flex h-11 w-fit items-center gap-2 self-start rounded-full border bg-card py-1 pr-4 pl-1 text-base font-semibold text-foreground shadow-md transition-colors hover:border-primary/50 active:scale-[0.98] active:bg-secondary"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            {backHref === "/" ? <House className="size-[1.1rem]" aria-hidden /> : <ChevronLeft className="size-5" aria-hidden />}
          </span>
          {backHref === "/" ? "Back to Home" : backLabel}
        </BackLink>
      )}
      <div className="mb-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && (
          <p className="text-base text-muted-foreground" lang="ur" dir="auto">
            {subtitle}
          </p>
        )}
      </div>
    </>
  );
}

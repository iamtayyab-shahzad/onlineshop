"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * A back button that returns to the page the customer really came from (the "all products" list, a
 * search, the cart…). When there is no earlier page of ours (opened from a link elsewhere), it goes to `href`.
 */
export function BackLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        const fromElsewhere = document.referrer !== "" && !document.referrer.startsWith(window.location.origin);
        if (window.history.length > 1 && !fromElsewhere) {
          e.preventDefault();
          router.back();
        }
      }}
    >
      {children}
    </Link>
  );
}

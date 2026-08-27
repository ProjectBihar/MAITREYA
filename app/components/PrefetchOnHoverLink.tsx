"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

type PrefetchOnHoverLinkProps = Omit<ComponentProps<typeof Link>, "prefetch"> & {
  href: string;
  prefetch?: boolean;
};

/**
 * Prefetch article routes on hover/focus instead of blocking the viewport with
 * default Link prefetch for every card in the grid.
 */
export default function PrefetchOnHoverLink({
  href,
  prefetch = false,
  onMouseEnter,
  onFocus,
  children,
  ...rest
}: PrefetchOnHoverLinkProps) {
  const router = useRouter();

  function warmPrefetch() {
    if (!prefetch) {
      router.prefetch(href);
    }
  }

  return (
    <Link
      href={href}
      prefetch={prefetch}
      onMouseEnter={(event) => {
        warmPrefetch();
        onMouseEnter?.(event);
      }}
      onFocus={(event) => {
        warmPrefetch();
        onFocus?.(event);
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}

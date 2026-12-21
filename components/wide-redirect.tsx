"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// The design has no score page at desktop width (rule R5): from the wide breakpoint (62.5rem, 1000 px) up, go to the rivalry page.
export function WideRedirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 62.5rem)");
    router.prefetch(to);
    const go = () => {
      if (wide.matches) router.replace(to);
    };
    go();
    wide.addEventListener("change", go);
    return () => wide.removeEventListener("change", go);
  }, [router, to]);
  return null;
}

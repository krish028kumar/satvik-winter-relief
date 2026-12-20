/**
 * SATVIK – PageTransition
 * Wrapper for subtle route-level fade/slide transitions using GSAP.
 */

import { useEffect, useRef } from "react";
import { pageEnter } from "@/lib/animations";

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const tween = pageEnter(el);
    return () => {
      tween?.kill();
      el.style.opacity = "";
      el.style.transform = "";
    };
  }, []);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}

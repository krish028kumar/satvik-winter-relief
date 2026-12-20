/**
 * SATVIK – GlassCard
 * Reusable glassmorphism card with hover lift.
 */

import { Fragment, type PropsWithChildren } from "react";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  hover?: boolean;
}

export function GlassCard({
  children,
  className = "",
  padding = "md",
  hover = true,
  ...props
}: GlassCardProps) {
  const paddingClasses = {
    none: "",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  return (
    <div
      {...props}
      className={`
        relative rounded-2xl bg-white/60 backdrop-blur-md border border-white/60 shadow-sm
        ${hover ? "transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-100/20" : ""}
        ${paddingClasses[padding]}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

export function GlassCardDark({
  children,
  className = "",
  padding = "md",
  hover = true,
  ...props
}: GlassCardProps) {
  const paddingClasses = {
    none: "",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  return (
    <div
      {...props}
      className={`
        relative rounded-2xl bg-[#0B1B33]/60 backdrop-blur-md border border-white/10 shadow-sm
        ${hover ? "transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-500/10" : ""}
        ${paddingClasses[padding]}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

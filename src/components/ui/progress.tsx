"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export function AnimatedProgress({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-100/10",
        className
      )}
    >
      <motion.div
        initial={prefersReduced ? { width: `${clamped}%` } : { width: 0 }}
        whileInView={{ width: `${clamped}%` }}
        viewport={{ once: true }}
        transition={{ duration: prefersReduced ? 0 : 0.85, ease: "easeOut" }}
        className="h-full rounded-full bg-gradient-to-r from-emerald-700 via-emerald-600 to-amber-500"
      />
    </div>
  );
}

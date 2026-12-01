"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Every Framer Motion animation respects the OS "reduce motion" setting by default. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

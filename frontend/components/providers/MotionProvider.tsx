"use client";

import { LazyMotion, domAnimation, MotionConfig, useReducedMotion } from "framer-motion";

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion={shouldReduceMotion ? "always" : "never"}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}


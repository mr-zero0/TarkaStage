import { motion, useScroll, useSpring } from "motion/react";

/**
 * Top scroll-progress filament driven by Motion.dev useScroll + useSpring.
 * Visualizes reading progress down the TarkaStage showcase without adding layout clutter.
 */
export function ScrollBeacon() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      className="scroll-beacon"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      aria-hidden="true"
    />
  );
}

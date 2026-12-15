import { MotionConfig, motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

import { type Address } from "./address";
import { HomeHero } from "./components/HomeHero";
import { ClosingStageSection } from "./components/LandingPrototypes";
import { Lesson } from "./components/Lesson";
import { ModuleList } from "./components/ModuleList";
import { KineticMarqueeBand } from "./components/MotionPrimitives";
import { ScrollBeacon } from "./components/ScrollBeacon";
import { TopBar } from "./components/TopBar";
import { syncHomeSeo } from "./seo";
import { useAddress } from "./useAddress";
import { useArrivalFocus } from "./useKeepFocus";

function HomeCollection({ address }: { address: Address }) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "start 0.35"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const headY = useTransform(smooth, [0, 1], [24, 0]);
  const headOpacity = useTransform(smooth, [0, 1], [0.22, 1]);

  return (
    <section ref={sectionRef} id="collection" className="collection" aria-label="Philosophy collection">
      <motion.div
        className="collection-head"
        style={reduced ? undefined : { y: headY, opacity: headOpacity }}
      >
        <h2>Explore philosophies &amp; thinkers</h2>
        <p className="collection-sub">Plain words, everyday analogies, and interactive scenes.</p>
      </motion.div>
      <ModuleList address={address} />
    </section>
  );
}

export function App() {
  const address = useAddress();
  const { module, mode, lang } = address;
  const list = useRef<HTMLElement>(null);
  // Coming back to the list without a reload, the keyboard starts at the list.
  useArrivalFocus(list, module === null);

  useEffect(() => {
    if (module === null) {
      syncHomeSeo();
    }
  }, [module]);

  return (
    <MotionConfig reducedMotion="user">
      {module === null ? <ScrollBeacon /> : null}
      <TopBar address={address} />
      {module !== null ? (
        // The key gives each lesson, mode and language a fresh start, so nothing fetched for the
        // last one stays on screen while the next one loads.
        <Lesson key={`${module} ${mode} ${lang}`} address={{ ...address, module }} />
      ) : (
        <main className="page home-page" ref={list} tabIndex={-1} aria-label="Lessons">
          <HomeHero address={address} />
          <HomeCollection address={address} />
          <KineticMarqueeBand />
          <ClosingStageSection address={address} />
        </main>
      )}
    </MotionConfig>
  );
}

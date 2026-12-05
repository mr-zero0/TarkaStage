import { MotionConfig } from "motion/react";
import { useRef } from "react";

import { HomeHero } from "./components/HomeHero";
import { Lesson } from "./components/Lesson";
import { ModuleList } from "./components/ModuleList";
import { ScrollBeacon } from "./components/ScrollBeacon";
import { TopBar } from "./components/TopBar";
import { useAddress } from "./useAddress";
import { useArrivalFocus } from "./useKeepFocus";

export function App() {
  const address = useAddress();
  const { module, mode, lang } = address;
  const list = useRef<HTMLElement>(null);
  // Coming back to the list without a reload, the keyboard starts at the list.
  useArrivalFocus(list, module === null);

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
          <section id="collection" className="collection" aria-label="Philosophy collection">
            <div className="collection-head">
              <h2>Explore all philosophies</h2>
              <p className="collection-sub">Plain words, everyday analogies, and interactive scenes.</p>
            </div>
            <ModuleList address={address} />
          </section>
        </main>
      )}
    </MotionConfig>
  );
}

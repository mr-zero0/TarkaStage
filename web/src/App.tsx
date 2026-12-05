import { useRef } from "react";

import { BrandMark } from "./components/BrandMark";
import { Lesson } from "./components/Lesson";
import { ModuleList } from "./components/ModuleList";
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
    <>
      <TopBar address={address} />
      {module !== null ? (
        // The key gives each lesson, mode and language a fresh start, so nothing fetched for the
        // last one stays on screen while the next one loads.
        <Lesson key={`${module} ${mode} ${lang}`} address={{ ...address, module }} />
      ) : (
        <main className="page" ref={list} tabIndex={-1} aria-label="Lessons">
          <h1 className="app-name">
            <BrandMark className="app-mark" />
            TarkaStage
          </h1>
          <ModuleList address={address} />
        </main>
      )}
    </>
  );
}

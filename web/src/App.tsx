import { Lesson } from "./components/Lesson";
import { ModuleList } from "./components/ModuleList";
import { useAddress } from "./useAddress";

export function App() {
  const address = useAddress();
  const { module } = address;

  // The key gives each lesson its own stage and scene state, however the reader got to it.
  return module !== null ? (
    <Lesson key={module} address={{ ...address, module }} />
  ) : (
    <main className="page">
      <h1 className="app-name">Philosophy</h1>
      <ModuleList address={address} />
    </main>
  );
}

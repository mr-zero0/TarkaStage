import { parseAddress } from "./address";
import { Lesson } from "./components/Lesson";
import { ModuleList } from "./components/ModuleList";

export function App() {
  const address = parseAddress(window.location.search);
  const { module } = address;

  return module !== null ? (
    <Lesson address={{ ...address, module }} />
  ) : (
    <main className="page">
      <h1 className="app-name">Philosophy</h1>
      <ModuleList address={address} />
    </main>
  );
}

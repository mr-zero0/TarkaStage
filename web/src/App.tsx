import { parseAddress } from "./address";
import { LessonHeader } from "./components/LessonHeader";
import { ModuleList } from "./components/ModuleList";

export function App() {
  const address = parseAddress(window.location.search);
  const { module } = address;

  return (
    <main className="page">
      {module !== null ? (
        <LessonHeader address={{ ...address, module }} />
      ) : (
        <>
          <h1 className="app-name">Philosophy</h1>
          <ModuleList address={address} />
        </>
      )}
    </main>
  );
}

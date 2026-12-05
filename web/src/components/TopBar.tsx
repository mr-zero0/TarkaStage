import { type Address, type Mode, buildAddress } from "../address";
import { getLanguages } from "../api/modules";
import { liveAddress, navigate } from "../useAddress";
import { useRequest } from "../useRequest";

const MODES: readonly { mode: Mode; name: string }[] = [
  { mode: "interactive", name: "Interactive" },
  { mode: "audio_only", name: "Audio only" },
  { mode: "no_audio", name: "No audio" },
];
// Audio-only is not offered until there is something to listen to.
const NOT_OFFERED: Mode = "audio_only";

/**
 * A language's name for the pill, and the language that name is written in: its own words
 * where the browser has them, English where it does not, the bare code as a last resort.
 */
export function languageLabel(code: string): { name: string; lang: string } {
  try {
    const lang = Intl.DisplayNames.supportedLocalesOf([code]).length > 0 ? code : "en";
    const name = new Intl.DisplayNames([lang], { type: "language" }).of(code);
    return { name: name ?? code, lang };
  } catch {
    // Not a language code the browser can read at all.
    return { name: code, lang: "en" };
  }
}

/** A change of setting keeps the reader where the browser's address says they are now. */
function change(setting: Partial<Pick<Address, "mode" | "lang">>): void {
  navigate(buildAddress({ ...liveAddress(), ...setting }), { replace: true });
}

/** The mode and language pills. Words only: no picture stands for sound (FR-2.2). */
export function TopBar({ address }: { address: Address }) {
  const [request] = useRequest(getLanguages);
  const known = request.status === "ready" ? (request.data ?? []) : [];
  // One language is no choice, so the pill only appears with two or more.
  const languages =
    known.length > 1 && !known.includes(address.lang) ? [...known, address.lang] : known;

  return (
    <div className="top-bar" role="group" aria-label="Settings">
      <select
        className="pill-select"
        aria-label="Mode"
        value={address.mode}
        onChange={(event) => {
          const chosen = MODES.find(({ mode }) => mode === event.target.value);
          if (chosen) {
            change({ mode: chosen.mode });
          }
        }}
      >
        {MODES.filter(({ mode }) => mode !== NOT_OFFERED || mode === address.mode).map(
          ({ mode, name }) => (
            <option key={mode} value={mode}>
              {name}
            </option>
          ),
        )}
      </select>
      {languages.length > 1 ? (
        <select
          className="pill-select"
          aria-label="Language"
          value={address.lang}
          onChange={(event) => change({ lang: event.target.value })}
        >
          {languages.map((code) => {
            const { name, lang } = languageLabel(code);
            return (
              <option key={code} value={code} lang={lang}>
                {name}
              </option>
            );
          })}
        </select>
      ) : null}
    </div>
  );
}

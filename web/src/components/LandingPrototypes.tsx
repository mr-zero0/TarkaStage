import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { type ReactNode, useRef, useState } from "react";

import { type Address, type Mode, buildAddress } from "../address";
import { Magnet } from "../reactbits/Magnet";
import { SpotlightCard } from "../reactbits/SpotlightCard";
import { navigate } from "../useAddress";
import { BrandMark } from "./BrandMark";
import { HighlightWipe } from "./MotionPrimitives";

const MODE_SIMULATOR: readonly {
  mode: Mode;
  label: string;
  tagline: string;
  summary: string;
  metrics: readonly { label: string; value: string }[];
}[] = [
  {
    mode: "interactive",
    label: "Interactive",
    tagline: "Visual stage + tactile controls",
    summary: "Manipulate variables, test dilemmas, and opt into subtle Web Audio cues.",
    metrics: [
      { label: "Stage", value: "60 FPS WebGL2" },
      { label: "Controls", value: "Sliders + dilemmas" },
      { label: "Audio", value: "Opt-in voiceover" },
    ],
  },
  {
    mode: "audio_only",
    label: "Audio only",
    tagline: "Calm studio listening",
    summary: "Spoken OGG narration mastered to -16 LUFS with live phrase & word sync.",
    metrics: [
      { label: "Tracks", value: "292 EN/HI OGG" },
      { label: "Player", value: "-10s / +10s · speed" },
      { label: "Backdrop", value: "Ambient aurora" },
    ],
  },
  {
    mode: "no_audio",
    label: "No audio",
    tagline: "Strict silent reading",
    summary: "Enforced at both server and client: zero sound files and zero timed word overlays.",
    metrics: [
      { label: "Sound files", value: "0 loaded" },
      { label: "Overlay nodes", value: "0 in DOM" },
      { label: "Stage", value: "Full 60 FPS motion" },
    ],
  },
];

const CLARITY_TOPICS = [
  {
    id: "ship-of-theseus",
    title: "The Ship of Theseus",
    hiTitle: "थीसियस का जहाज़",
    tradition: "Greek · Thought experiment",
    analogy:
      "You crack your phone screen, swap the battery, then replace the frame. Not one original screw stays—yet all your photos and habits still make it yours.",
    hiAnalogy:
      "मान लीजिए आप अपने फ़ोन की स्क्रीन, बैटरी और फ्रेम धीरे-धीरे बदल देते हैं—एक भी पुराना पुर्ज़ा न बचने पर भी क्या वह वही फ़ोन है?",
    source: "Plutarch, Life of Theseus (c. 100 CE) · Thomas Hobbes, De Corpore (1655)",
    hiSource: "प्लूटार्क, लाइफ ऑफ़ थीसियस (लगभग 100 ई.) · थॉमस हॉब्स (1655)",
  },
  {
    id: "stoic-control",
    title: "Stoic Control",
    hiTitle: "स्टोइक नियंत्रण",
    tradition: "Greek · School",
    analogy:
      "Sort every morning between two bowls: traffic delays and other people's moods go outside your reach; your next breath, tone, and effort stay in your hands.",
    hiAnalogy:
      "ट्रैफ़िक और मौसम आपके वश में नहीं, पर आपकी अगली प्रतिक्रिया, धैर्य और प्रयास पूरी तरह आपके हाथ में हैं।",
    source: "Epictetus, Enchiridion 1.1 (c. 125 CE) · Marcus Aurelius, Meditations",
    hiSource: "एपिक्टेटस, एन्किरीडियन 1.1 · मार्कस ऑरेलियस, मेडिटेशन्स",
  },
  {
    id: "wu-wei",
    title: "Wu Wei: Effortless Flow",
    hiTitle: "वू वेई: सहज प्रवाह",
    tradition: "Chinese · School",
    analogy:
      "Stiff timber snaps against a winter gale while hollow bamboo bends low and springs right back—moving with the grain rather than wrestling the current.",
    hiAnalogy:
      "कठोर लकड़ी आँधी में टूट जाती है, पर बाँस झुककर हवा को रास्ता देता है और फिर सीधा खड़ा हो जाता है।",
    source: "Laozi, Dao De Jing Ch. 43 & 76 · Zhuangzi, Cook Ding parable",
    hiSource: "लाओत्ज़े, ताओ ते चिंग अध्याय 43 व 76 · ज़ुआंग्ज़ी",
  },
  {
    id: "platos-cave",
    title: "Plato's Cave",
    hiTitle: "प्लेटो की गुफा",
    tradition: "Greek · Philosopher",
    analogy:
      "If you only ever watched silhouettes on a wall, you would mistake shadows for solid things—until stepping outside stings your eyes and reveals the sun.",
    hiAnalogy:
      "अगर किसी ने बचपन से केवल दीवार पर परछाइयाँ देखी हों, तो वह उन्हें ही असली दुनिया मान बैठेगा—जब तक बाहर की धूप न देखे।",
    source: "Plato, Republic Book VII (514a–520a, c. 375 BCE)",
    hiSource: "प्लेटो, रिपब्लिक पुस्तक VII (लगभग 375 ई.पू.)",
  },
  {
    id: "atheism-naturalism",
    title: "Atheism",
    hiTitle: "नास्तिकता: बिना मत के तर्क",
    tradition: "Global · School",
    analogy:
      "Clearing morning mist from a hill observatory: you trace constellations by repeatable evidence rather than clinging to ancient fear.",
    hiAnalogy:
      "जैसे धुंध छंटने पर दूरबीन से तारे साफ दिखते हैं—भय के बजाय ठोस प्रमाण और करुणा से संसार समझना।",
    source: "David Hume, Dialogues Concerning Natural Religion (1779) · Cārvāka Tradition",
    hiSource: "डेविड ह्यूम, डायलॉग्स कंसर्निंग नेचुरल रिलिजन (1779) · चार्वाक परंपरा",
  },
  {
    id: "theism-sacred-order",
    title: "Theism",
    hiTitle: "आस्तिकता: अस्तित्व का आधार",
    tradition: "Global · School",
    analogy:
      "Imagine three brass oil lamps shining because one deeper flame lit each wick—asking what sustains order itself rather than any mere object.",
    hiAnalogy:
      "जैसे तीन दीप एक ही मूल लौ से प्रकाश पाते हैं—ईश्वरवाद पूछता है कि स्वयं अस्तित्व और नियम का आधार क्या है।",
    source: "Thomas Aquinas, Summa Theologiae (Five Ways) · Rāmānuja, Śrī Bhāṣya",
    hiSource: "थॉमस एक्विनास, सुम्मा थियोलॉजिया · रामानुजाचार्य, श्रीभाष्य",
  },
] as const;

const SIM_WORDS = [
  "What",
  "feels",
  "real",
  "inside",
  "habit",
  "may",
  "only",
  "be",
  "a",
  "shadow.",
] as const;

/** Scroll-driven section wrapper using Motion.dev useScroll + useSpring for 3D camera settle. */
function ScrollStoryBand({
  id,
  className = "",
  label,
  tiltDirection = 1,
  children,
}: {
  id?: string;
  className?: string;
  label: string;
  tiltDirection?: 1 | -1;
  children: (progress: MotionValue<number>) => ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const y = useTransform(smooth, [0, 0.35, 0.78, 1], [38, 0, 0, -24]);
  const rotateX = useTransform(smooth, [0, 0.36], [5, 0]);
  const rotateY = useTransform(smooth, [0, 0.36], [tiltDirection * 3.5, 0]);
  const scale = useTransform(smooth, [0, 0.36, 0.84, 1], [0.96, 1, 1, 0.985]);
  const opacity = useTransform(smooth, [0, 0.28, 0.85, 1], [0.62, 1, 1, 0.72]);

  return (
    <section ref={ref} id={id} className={`story-band ${className}`.trim()} aria-label={label}>
      <motion.div
        className="story-band-inner"
        style={
          reduced
            ? undefined
            : { y, scale, opacity, rotateX, rotateY, transformPerspective: 1200 }
        }
      >
        {children(smooth)}
      </motion.div>
    </section>
  );
}

/** Scroll-scrubbed SVG prism splitting one thread of inquiry into the 3 sensory paths. */
function SensoryPrismBridge({ progress }: { progress: MotionValue<number> }) {
  const reduced = useReducedMotion();
  const pathLength = useTransform(progress, [0.08, 0.42], [0.1, 1]);
  const glowOpacity = useTransform(progress, [0.15, 0.45], [0.25, 1]);

  return (
    <div className="story-prism" aria-hidden="true">
      <svg viewBox="0 0 360 56" fill="none">
        <motion.path
          d="M12 28 H148 L218 10 H348"
          stroke="#f2c26b"
          strokeOpacity="0.6"
          strokeWidth="1.5"
          strokeLinecap="round"
          style={reduced ? undefined : { pathLength }}
        />
        <motion.path
          d="M148 28 H348"
          stroke="#f6ebd5"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
          style={reduced ? undefined : { pathLength }}
        />
        <motion.path
          d="M148 28 L218 46 H348"
          stroke="#a63a2b"
          strokeOpacity="0.65"
          strokeWidth="1.5"
          strokeLinecap="round"
          style={reduced ? undefined : { pathLength }}
        />
        <motion.polygon
          points="148,14 166,28 148,42 130,28"
          fill="#2b180e"
          stroke="#f2c26b"
          strokeWidth="1.5"
          style={reduced ? undefined : { opacity: glowOpacity }}
        />
      </svg>
    </div>
  );
}

/** Interactive Section 2: live 3-mode sensory simulator demonstrating Interactive, Audio only, and No audio. */
export function ModesPrototypeSection({ address }: { address: Address }) {
  const [previewMode, setPreviewMode] = useState<Mode>(address.mode);
  const [choice, setChoice] = useState<"repaired" | "planks" | null>(null);
  const [activeWord, setActiveWord] = useState(3);
  const reduced = useReducedMotion();

  const currentMeta =
    MODE_SIMULATOR.find((item) => item.mode === previewMode) ?? MODE_SIMULATOR[0];

  return (
    <ScrollStoryBand
      id="prototype-modes"
      className="story-band--modes"
      label="Sensory modes"
      tiltDirection={1}
    >
      {(progress) => (
        <div className="story-split">
          <div className="story-copy">
            <span className="story-eyebrow">
              <HighlightWipe>SENSORY MODES</HighlightWipe>
            </span>
            <h2 className="story-heading story-heading--kinetic">
              ONE IDEA. <em className="manifesto-serif">Three</em> PATHS.
            </h2>
            <SensoryPrismBridge progress={progress} />
            <div className="kinetic-hud-grid" aria-label="Mode isolation telemetry">
              <div className="kinetic-hud-pill">
                <span>INTERACTIVE</span>
                <strong>60 FPS STAGE</strong>
              </div>
              <div className="kinetic-hud-pill">
                <span>AUDIO ONLY</span>
                <strong>-16 LUFS SYNC</strong>
              </div>
              <div className="kinetic-hud-pill">
                <span>NO AUDIO</span>
                <strong>0 DOM OVERLAYS</strong>
              </div>
            </div>
          </div>

          <SpotlightCard className="prototype-card">
            <div className="prototype-card-head">
              <div className="prototype-tabs" role="tablist" aria-label="Sensory mode prototype">
                {MODE_SIMULATOR.map((item) => {
                  const selected = item.mode === previewMode;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={selected ? "prototype-tab active" : "prototype-tab"}
                      onClick={() => setPreviewMode(item.mode)}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="prototype-mode-pill"
                          className="prototype-tab-bg"
                          transition={
                            reduced
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 400, damping: 32 }
                          }
                        />
                      ) : null}
                      <span className="prototype-tab-label">{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <span className="prototype-badge">{currentMeta.tagline}</span>
            </div>

            <motion.div
              key={previewMode}
              className="prototype-surface"
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="prototype-summary">{currentMeta.summary}</p>

              {previewMode === "interactive" ? (
                <div className="sim-interactive">
                  <p className="sim-prompt">
                    Every plank on Theseus&apos;s ship is replaced. Which stays the original?
                  </p>
                  <div className="sim-choices">
                    <button
                      type="button"
                      className={choice === "repaired" ? "sim-choice active" : "sim-choice"}
                      aria-pressed={choice === "repaired"}
                      onClick={() => setChoice("repaired")}
                    >
                      The repaired ship
                    </button>
                    <button
                      type="button"
                      className={choice === "planks" ? "sim-choice active" : "sim-choice"}
                      aria-pressed={choice === "planks"}
                      onClick={() => setChoice("planks")}
                    >
                      The reassembled planks
                    </button>
                  </div>
                  {choice ? (
                    <p className="sim-feedback">
                      {choice === "repaired"
                        ? "Continuous story & function win—just like your body renewing cells over time."
                        : "Original material anchors sameness—every timber from the hero's voyage."}
                    </p>
                  ) : (
                    <p className="sim-hint">Pick a stance to preview instant dilemma feedback.</p>
                  )}
                </div>
              ) : previewMode === "audio_only" ? (
                <div className="sim-listening">
                  <div className="sim-waves" aria-hidden="true">
                    {[0.45, 0.82, 1, 0.65, 0.9, 0.5, 0.76, 0.4].map((scale, i) => (
                      <motion.span
                        key={i}
                        className="sim-wave-bar"
                        animate={
                          reduced
                            ? undefined
                            : {
                                scaleY: [scale, Math.max(0.25, 1.15 - scale), scale],
                              }
                        }
                        transition={{
                          duration: 1.4 + i * 0.12,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                      />
                    ))}
                  </div>
                  <div className="sim-phrase" aria-label="Word sync preview">
                    {SIM_WORDS.map((word, idx) => (
                      <button
                        key={`${word}-${idx}`}
                        type="button"
                        className={idx <= activeWord ? "sim-token is-lit" : "sim-token"}
                        onClick={() => setActiveWord(idx)}
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                  <p className="sim-hint">Click any word above to preview timed follow-along state.</p>
                </div>
              ) : (
                <div className="sim-silent">
                  <div className="sim-silent-banner">
                    <strong>Strict Silent Isolation Active</strong>
                    <span>No sound assets requested · No timed text overlays rendered</span>
                  </div>
                  <p className="sim-silent-copy">
                    Quiet-space learners see only crisp motion graphics, everyday analogies, and
                    concise scene cards—safe for libraries, commutes, and screen readers.
                  </p>
                </div>
              )}

              <div className="prototype-metrics">
                {currentMeta.metrics.map((m) => (
                  <div key={m.label} className="prototype-metric">
                    <span>{m.label}</span>
                    <strong>{m.value}</strong>
                  </div>
                ))}
              </div>
            </motion.div>

            <div className="prototype-card-foot">
              <span className="prototype-foot-note">
                Active site mode: <strong>{address.mode.replace("_", " ")}</strong>
              </span>
              <button
                type="button"
                className="quiet-button prototype-apply"
                onClick={() =>
                  navigate(buildAddress({ ...address, mode: previewMode }), { replace: true })
                }
              >
                Use {currentMeta.label} mode &#8594;
              </button>
            </div>
          </SpotlightCard>
        </div>
      )}
    </ScrollStoryBand>
  );
}

/** Interactive Section 3: live Plain Analogy, Go Deeper citation, and EN/HI bilingual prototype. */
export function ClarityPrototypeSection({ address }: { address: Address }) {
  const [topicId, setTopicId] = useState<string>(CLARITY_TOPICS[0].id);
  const [layer, setLayer] = useState<"analogy" | "deeper">("analogy");
  const [lang, setLang] = useState<"en" | "hi">(address.lang === "hi" ? "hi" : "en");
  const reduced = useReducedMotion();

  const topic = CLARITY_TOPICS.find((t) => t.id === topicId) ?? CLARITY_TOPICS[0];
  const displayTitle = lang === "hi" ? topic.hiTitle : topic.title;
  const displayBody =
    layer === "analogy"
      ? lang === "hi"
        ? topic.hiAnalogy
        : topic.analogy
      : lang === "hi"
        ? topic.hiSource
        : topic.source;

  return (
    <ScrollStoryBand
      id="prototype-clarity"
      className="story-band--clarity"
      label="Plain language and languages"
      tiltDirection={-1}
    >
      {() => (
        <div className="story-split story-split--reversed">
          <SpotlightCard className="prototype-card browser-mock">
            <div className="browser-mock-bar">
              <span className="browser-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="browser-address">tarkalens.vercel.app/lessons/{topic.id}</span>
              <div className="browser-lang-switch" role="group" aria-label="Prototype language">
                <button
                  type="button"
                  className={lang === "en" ? "browser-lang active" : "browser-lang"}
                  aria-pressed={lang === "en"}
                  onClick={() => setLang("en")}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={lang === "hi" ? "browser-lang active" : "browser-lang"}
                  aria-pressed={lang === "hi"}
                  onClick={() => setLang("hi")}
                >
                  हिन्दी
                </button>
              </div>
            </div>

            <motion.div
              key={`${topic.id}-${layer}-${lang}`}
              className="browser-mock-body"
              lang={lang}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="browser-tradition">{topic.tradition}</span>
              <h3 className="browser-title">{displayTitle}</h3>
              <p className="browser-copy">{displayBody}</p>
            </motion.div>

            <div className="browser-layer-toggle" role="tablist" aria-label="Explanation depth">
              <button
                type="button"
                role="tab"
                aria-selected={layer === "analogy"}
                className={layer === "analogy" ? "layer-pill active" : "layer-pill"}
                onClick={() => setLayer("analogy")}
              >
                Everyday analogy
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={layer === "deeper"}
                className={layer === "deeper" ? "layer-pill active" : "layer-pill"}
                onClick={() => setLayer("deeper")}
              >
                Go Deeper (Primary source)
              </button>
            </div>

            <div className="browser-topic-chips" role="group" aria-label="Sample philosophy topics">
              {CLARITY_TOPICS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.id === topic.id ? "topic-pill active" : "topic-pill"}
                  aria-pressed={item.id === topic.id}
                  onClick={() => setTopicId(item.id)}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </SpotlightCard>

          <div className="story-copy">
            <span className="story-eyebrow">
              <HighlightWipe>PLAIN WORDS &amp; REACH</HighlightWipe>
            </span>
            <h2 className="story-heading story-heading--kinetic">
              PLAIN ANALOGY. <em className="manifesto-serif">Deep</em> ROOTS.
            </h2>
            <div className="clarity-orbital-graphic" aria-hidden="true">
              <svg viewBox="0 0 320 92" fill="none">
                <ellipse cx="160" cy="46" rx="142" ry="30" stroke="rgb(242 194 107 / 0.28)" strokeWidth="1.2" strokeDasharray="5 6" />
                <ellipse cx="160" cy="46" rx="92" ry="18" stroke="rgb(246 235 213 / 0.25)" strokeWidth="1.2" />
                <circle cx="160" cy="46" r="10" fill="#a63a2b" stroke="#f2c26b" strokeWidth="1.5" />
                <circle cx="48" cy="30" r="4" fill="#f2c26b" />
                <circle cx="272" cy="62" r="4" fill="#f2c26b" />
                <circle cx="232" cy="32" r="3.5" fill="#f6ebd5" />
              </svg>
            </div>
            <div className="kinetic-hud-grid" aria-label="Language and source reach">
              <div className="kinetic-hud-pill">
                <span>MODULES</span>
                <strong>40 LESSONS</strong>
              </div>
              <div className="kinetic-hud-pill">
                <span>OFFLINE PACKS</span>
                <strong>EN &amp; HI</strong>
              </div>
              <div className="kinetic-hud-pill">
                <span>LIVE TRANSLATE</span>
                <strong>22+ SCRIPTS</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </ScrollStoryBand>
  );
}

/** Closing invitation card echoing PassDrop's finale CTA in TarkaLens's warm theatre theme. */
export function ClosingStageSection({ address }: { address: Address }) {
  const reduced = useReducedMotion();

  return (
    <section className="closing-stage" aria-label="Get started">
      <motion.div
        className="closing-stage-card"
        initial={reduced ? false : { opacity: 0.72, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={reduced ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="closing-stage-glow" aria-hidden="true" />
        <div className="closing-stage-brand">
          <BrandMark className="closing-stage-mark" animated />
          <span className="closing-stage-wordmark">
            Tarka<span className="brand-lens">Lens</span>
          </span>
          <span className="closing-stage-eyebrow">PHILOSOPHY EXPLAINED SIMPLY</span>
        </div>
        <h2 className="closing-stage-headline">
          ALWAYS QUESTIONING <em className="manifesto-serif">the</em> SHADOWS.
        </h2>
        <p>100% free, open source, and crafted for calm curiosity across every device.</p>
        <div className="closing-stage-actions">
          <Magnet>
            <button
              type="button"
              className="hero-primary"
              onClick={() =>
                navigate(buildAddress({ ...address, module: "ship-of-theseus", scene: null }))
              }
            >
              Start with Ship of Theseus &#8594;
            </button>
          </Magnet>
          <button
            type="button"
            className="quiet-button hero-secondary"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
            }}
          >
            Back to top &#8593;
          </button>
        </div>
      </motion.div>
    </section>
  );
}

import type { Lesson, ModuleSummary } from "./api/modules";

const SITE_NAME = "TarkaStage";
const DEFAULT_TITLE = "TarkaStage — Philosophy in Plain Motion";
const DEFAULT_DESCRIPTION =
  "Explore philosophers, classic thought experiments, and world traditions in everyday language through interactive WebGL2 shadow-theatre stages, spoken narration, and silent reading.";

function setMeta(attr: "name" | "property", key: string, content: string): void {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.content = content;
}

function setCanonical(path: string): void {
  const origin =
    typeof window !== "undefined" && window.location.origin && window.location.origin !== "null"
      ? window.location.origin
      : "";
  const href = `${origin}${path}`;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = href;
  setMeta("property", "og:url", href);
}

function setJsonLd(payload: Record<string, unknown>): void {
  let script = document.head.querySelector("#tarkastage-jsonld") as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement("script");
    script.id = "tarkastage-jsonld";
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function syncHomeSeo(modules: ModuleSummary[] = []): void {
  document.title = DEFAULT_TITLE;
  setMeta("name", "description", DEFAULT_DESCRIPTION);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:title", DEFAULT_TITLE);
  setMeta("property", "og:description", DEFAULT_DESCRIPTION);
  setMeta("name", "twitter:title", DEFAULT_TITLE);
  setMeta("name", "twitter:description", DEFAULT_DESCRIPTION);
  setCanonical("/");

  setJsonLd({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    inLanguage: "en",
    ...(modules.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            itemListElement: modules.map((mod, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: mod.title,
              description: mod.oneLineHook,
              url: `/lessons/${mod.slug}`,
            })),
          },
        }
      : {}),
  });
}

export function syncLessonSeo(lesson: Lesson): void {
  const tradition = lesson.tradition ? `${lesson.tradition} Philosophy` : "Philosophy";
  const title = `${lesson.title} — ${SITE_NAME} | ${tradition}`;
  const description = lesson.oneLineHook || lesson.everydayAnalogy || DEFAULT_DESCRIPTION;
  const canonicalPath = `/lessons/${lesson.slug}`;

  document.title = title;
  setMeta("name", "description", description);
  setMeta("property", "og:type", "article");
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", description);
  setCanonical(canonicalPath);

  setJsonLd({
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lesson.title,
    headline: lesson.title,
    description,
    about: lesson.tradition ? `${lesson.tradition} philosophy` : "Philosophy",
    educationalLevel: "Beginner",
    learningResourceType: "Interactive Philosophy Lesson",
    inLanguage: lesson.language || "en",
    url: canonicalPath,
    ...(lesson.sources?.length
      ? {
          citation: lesson.sources.map((source) =>
            [source.work, source.author, source.period].filter(Boolean).join(", "),
          ),
        }
      : {}),
  });
}

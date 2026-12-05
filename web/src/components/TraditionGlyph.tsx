import { motion } from "motion/react";

/**
 * Custom original vector motifs for world philosophical traditions and platform pillars.
 * Pure geometric strokes using theme palette tokens; zero speaker/caption imagery (FR-2.2).
 */
export function TraditionGlyph({ kind }: { kind: string }) {
  const key = kind.toLowerCase();

  return (
    <motion.svg
      className="tradition-glyph"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      whileHover={{ scale: 1.12, rotate: 2 }}
      transition={{ type: "spring", stiffness: 360, damping: 20 }}
    >
      {key === "indian" ? (
        <>
          <path
            d="M12 4C9.5 7.5 9.5 11.5 12 14.5C14.5 11.5 14.5 7.5 12 4Z"
            stroke="var(--lamp, #f2c26b)"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M5.5 11.5C7 14 9.5 15.5 12 15.5C14.5 15.5 17 14 18.5 11.5"
            stroke="var(--cloth, #f6ebd5)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M6.5 18.5H17.5"
            stroke="var(--dye-red, #a63a2b)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      ) : key === "greek" ? (
        <>
          <path
            d="M4.5 9L12 4.5L19.5 9H4.5Z"
            stroke="var(--lamp, #f2c26b)"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 12V17.5M12 12V17.5M16.5 12V17.5"
            stroke="var(--cloth, #f6ebd5)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M5 19.5H19"
            stroke="var(--dye-red, #a63a2b)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      ) : key === "chinese" ? (
        <>
          <path
            d="M4 13.5C7 10.5 10 10.5 12 13.5C14 16.5 17 16.5 20 13.5"
            stroke="var(--cloth, #f6ebd5)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M4 18C7 15.5 10 15.5 12 18C14 20.5 17 20.5 20 18"
            stroke="var(--dye-red, #a63a2b)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M12 10.5C13.8 8.8 15.8 7.5 18 7.2C17.6 9.4 16.2 11 14 11.5"
            stroke="var(--lamp, #f2c26b)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : key === "african" ? (
        <>
          <circle cx="12" cy="7" r="2.3" stroke="var(--lamp, #f2c26b)" strokeWidth="1.7" />
          <circle cx="7" cy="16.5" r="2.3" stroke="var(--cloth, #f6ebd5)" strokeWidth="1.7" />
          <circle cx="17" cy="16.5" r="2.3" stroke="var(--cloth, #f6ebd5)" strokeWidth="1.7" />
          <path
            d="M10.4 9L8.2 14.3M13.6 9L15.8 14.3M9.5 16.5H14.5"
            stroke="var(--dye-red, #a63a2b)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      ) : key === "modern" ? (
        <>
          <path
            d="M4 16.5H20"
            stroke="var(--cloth, #f6ebd5)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M6.5 16.5C8.5 10.5 15.5 10.5 17.5 16.5"
            stroke="var(--lamp, #f2c26b)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="12" cy="7.5" r="2" fill="var(--dye-red, #a63a2b)" />
        </>
      ) : key === "global" ? (
        <>
          <circle cx="12" cy="12" r="7.5" stroke="var(--cloth, #f6ebd5)" strokeWidth="1.7" />
          <ellipse cx="12" cy="12" rx="3.4" ry="7.5" stroke="var(--lamp, #f2c26b)" strokeWidth="1.5" />
          <path d="M4.8 12H19.2" stroke="var(--dye-red, #a63a2b)" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : key === "existential" ? (
        <>
          <path
            d="M4 18.5L11 7.5L15.5 14L17.8 11L20.5 18.5H4Z"
            stroke="var(--cloth, #f6ebd5)"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="11" cy="5.2" r="1.7" fill="var(--lamp, #f2c26b)" />
        </>
      ) : key === "stage" ? (
        <>
          <rect x="3.5" y="5" width="17" height="12" rx="2.5" stroke="var(--cloth, #f6ebd5)" strokeWidth="1.7" />
          <circle cx="12" cy="10.5" r="2.5" fill="var(--lamp, #f2c26b)" />
          <path d="M7 19.5H17" stroke="var(--dye-red, #a63a2b)" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : key === "languages" ? (
        <>
          <circle cx="12" cy="12" r="7.5" stroke="var(--cloth, #f6ebd5)" strokeWidth="1.7" />
          <ellipse cx="12" cy="12" rx="3.4" ry="7.5" stroke="var(--lamp, #f2c26b)" strokeWidth="1.5" />
          <path d="M4.8 12H19.2" stroke="var(--dye-red, #a63a2b)" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="5" y="5" width="14" height="14" rx="3" stroke="var(--cloth, #f6ebd5)" strokeWidth="1.7" />
          <path d="M8.5 10H15.5M8.5 14H13.5" stroke="var(--lamp, #f2c26b)" strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
    </motion.svg>
  );
}

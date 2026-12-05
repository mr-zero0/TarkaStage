/**
 * Original geometric emblem for TarkaStage (CC0-1.0 / MIT, zero third-party assets).
 * Uses the theme's CSS custom properties so it stays consistent with tokens.css.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7"
        fill="var(--theatre, #24160f)"
        stroke="var(--theatre-raised, #3b281c)"
      />
      <circle cx="16" cy="7.8" r="2.9" fill="var(--lamp, #f2c26b)" />
      <path
        d="M7.5 16Q16 12.2 24.5 16"
        stroke="var(--cloth, #f6ebd5)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M16 14.3V21"
        stroke="var(--cloth, #f6ebd5)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M8.5 26.6Q16 23.8 23.5 26.6"
        stroke="var(--dye-red, #a63a2b)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

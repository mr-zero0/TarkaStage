import "./ShinyText.css";

interface ShinyTextProps {
  text: string;
  disabled?: boolean;
  speed?: number;
  className?: string;
}

/**
 * React Bits–inspired metallic shimmer text using CSS background-position animation
 * in TarkaStage's warm cloth/lamp palette. Automatically halts under reduced motion.
 */
export function ShinyText({
  text,
  disabled = false,
  speed = 4.5,
  className = "",
}: ShinyTextProps) {
  return (
    <span
      className={`shiny-text ${disabled ? "is-disabled" : ""} ${className}`.trim()}
      style={{ animationDuration: `${speed}s` }}
    >
      {text}
    </span>
  );
}

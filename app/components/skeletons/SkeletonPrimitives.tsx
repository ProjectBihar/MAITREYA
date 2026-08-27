import type { CSSProperties, ReactNode } from "react";

type SkProps = {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  "aria-hidden"?: boolean;
};

export function Sk({
  className = "",
  style,
  children,
  "aria-hidden": ariaHidden = true,
}: SkProps) {
  return (
    <div
      className={`pj-skeleton ${className}`.trim()}
      style={style}
      aria-hidden={ariaHidden}
    >
      {children}
    </div>
  );
}

export function SkLine({
  width = "100%",
  height = 14,
  className = "",
  style,
}: {
  width?: string | number;
  height?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Sk
      className={`pj-skeleton-line ${className}`.trim()}
      style={{ width, height, ...style }}
    />
  );
}

export function SkBlock({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <Sk className={className} style={style} />;
}

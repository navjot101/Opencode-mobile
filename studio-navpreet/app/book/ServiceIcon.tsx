import type { ReactElement } from "react";
import type { ServiceType } from "@/lib/types";

// Hand-drawn thin-line service icons. Slightly imperfect coordinates give the
// strokes a sketched, drafting-table feel; stroke inherits currentColor.

const PATHS: Record<ServiceType, ReactElement> = {
  "new-home": (
    <>
      <path d="M3.4 11.3L12 4.1l8.6 7.3" />
      <path d="M5.7 10.1v9.4h12.6v-9.3" />
      <path d="M10.1 19.3v-4.8h3.8v4.9" />
      <path d="M16.2 6.4V4.3h2.1v3.9" />
    </>
  ),
  renovation: (
    <>
      <path d="M4.4 5.4h10.9v4.1H4.5z" />
      <path d="M15.3 7.3h3.9v4.3h-7.1v2.7" />
      <path d="M11 14.3h2.2v5.4H11z" />
      <path d="M6.2 7.4h7.2" strokeDasharray="1.5 2" />
    </>
  ),
  interiors: (
    <>
      <path d="M8.1 4.4h7.8l-2.1 5.2h-3.7z" />
      <path d="M12 9.6v9.6" />
      <path d="M8.4 19.6h7.2" />
      <path d="M12 12.4l2.6-1.4" strokeDasharray="1.5 2" />
    </>
  ),
  commercial: (
    <>
      <path d="M4.6 20V6.4l8.3-2.1V20" />
      <path d="M12.9 9.4h6.5V20" />
      <path d="M3.1 20.1h17.8" />
      <path d="M7.2 8.6h3M7.2 12.1h3M7.2 15.6h3" />
      <path d="M15.4 12.6h1.9M15.4 16h1.9" />
    </>
  ),
  "3d-visualization": (
    <>
      <path d="M12 3.7l8 4.4v7.7l-8 4.4-8-4.3V8.2z" />
      <path d="M4.1 8.2l7.9 4.4 7.9-4.4" />
      <path d="M12 12.6v7.6" />
      <path d="M8 6l8 4.4" strokeDasharray="1.5 2" />
    </>
  ),
};

export default function ServiceIcon({
  type,
  className,
}: {
  type: ServiceType;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? "h-6 w-6"}
      aria-hidden="true"
    >
      {PATHS[type]}
    </svg>
  );
}

// Tiny stroke icon set for the studio console (no icon deps).

import type { ReactNode } from "react";

function Svg({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className ?? "h-4 w-4"}
    >
      {children}
    </svg>
  );
}

type P = { className?: string };

export const IconPlus = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const IconX = ({ className }: P) => (
  <Svg className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const IconCheck = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 12.5l5 5L20 6.5" />
  </Svg>
);

export const IconTrash = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6" />
  </Svg>
);

export const IconUp = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </Svg>
);

export const IconDown = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 5v14M5 12l7 7 7-7" />
  </Svg>
);

export const IconEdit = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 20h4L20 8l-4-4L4 16v4zM13.5 6.5l4 4" />
  </Svg>
);

export const IconEye = ({ className }: P) => (
  <Svg className={className}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

export const IconUpload = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
  </Svg>
);

export const IconCube = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 2l9 5v10l-9 5-9-5V7l9-5zM12 12l9-5M12 12v10M12 12L3 7" />
  </Svg>
);

export const IconImage = ({ className }: P) => (
  <Svg className={className}>
    <rect x="3" y="4" width="18" height="16" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="M3 17l5-4 4 3 4-4 5 5" />
  </Svg>
);

export const IconGallery = ({ className }: P) => (
  <Svg className={className}>
    <rect x="3" y="3" width="8" height="8" />
    <rect x="13" y="3" width="8" height="8" />
    <rect x="3" y="13" width="8" height="8" />
    <rect x="13" y="13" width="8" height="8" />
  </Svg>
);

export const IconText = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 6h16M4 10h16M4 14h10M4 18h7" />
  </Svg>
);

export const IconQuote = ({ className }: P) => (
  <Svg className={className}>
    <path d="M5 16c0-4 2-7 5-9l1 1.5C9 10 8 11.5 7.8 13H10v5H5v-2zM14 16c0-4 2-7 5-9l1 1.5c-2 1.5-3 3-3.2 4.5H19v5h-5v-2z" />
  </Svg>
);

export const IconHero = ({ className }: P) => (
  <Svg className={className}>
    <rect x="3" y="4" width="18" height="16" />
    <path d="M3 9h18M7 13h7M7 16h5" />
  </Svg>
);

export const IconCta = ({ className }: P) => (
  <Svg className={className}>
    <rect x="3" y="8" width="18" height="8" />
    <path d="M9 12h6M13 10l2 2-2 2" />
  </Svg>
);

export const IconExternal = ({ className }: P) => (
  <Svg className={className}>
    <path d="M14 4h6v6M20 4L10 14M18 13v7H4V6h7" />
  </Svg>
);

export const IconChevron = ({ className }: P) => (
  <Svg className={className}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
);

export const IconPhone = ({ className }: P) => (
  <Svg className={className}>
    <path d="M5 3h4l2 5-2.5 1.5a12 12 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z" />
  </Svg>
);

export const IconMail = ({ className }: P) => (
  <Svg className={className}>
    <rect x="3" y="5" width="18" height="14" />
    <path d="M3 7l9 6 9-6" />
  </Svg>
);

export const IconChat = ({ className }: P) => (
  <Svg className={className}>
    <path d="M21 12a8 8 0 01-8 8H4l2.5-2.5A8 8 0 1121 12z" />
    <path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" />
  </Svg>
);

export const IconCalendar = ({ className }: P) => (
  <Svg className={className}>
    <rect x="3" y="5" width="18" height="16" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Svg>
);

export const IconLogout = ({ className }: P) => (
  <Svg className={className}>
    <path d="M9 4H4v16h5M15 8l4 4-4 4M19 12H9" />
  </Svg>
);
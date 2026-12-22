import type { SVGProps } from 'react';

/**
 * Small icons of the Kamui header, menu drawer and announcement bar. The bigger line icons
 * shared with the rest of the theme are in `../icons`. Size comes from the stylesheet, colour
 * from `currentColor`.
 */

type IconProps = SVGProps<SVGSVGElement>;

const line = (strokeWidth: number): IconProps => ({
  viewBox: '0 0 24 24',
  width: 20,
  height: 20,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
});

export const WhatsAppIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" width={20} height={20} fill="currentColor" aria-hidden {...props}>
    <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.98c0 1.98.58 3.83 1.57 5.39L2 22l4.78-1.56a9.95 9.95 0 0 0 5.25 1.49c5.51 0 9.98-4.47 9.98-9.98C22.01 6.47 17.54 2 12.03 2Zm0 18.18c-1.64 0-3.17-.49-4.45-1.33l-.32-.2-2.84.93.94-2.77-.21-.33a8.18 8.18 0 0 1-1.36-4.5c0-4.53 3.69-8.22 8.24-8.22 4.53 0 8.22 3.69 8.22 8.22 0 4.53-3.69 8.2-8.22 8.2Zm4.51-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.06 0 1.21.88 2.39 1 2.55.12.17 1.74 2.66 4.21 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.47-.29Z" />
  </svg>
);

export const HeartIcon = (props: IconProps) => (
  <svg {...line(1.75)} {...props}>
    <path d="M19.5 12.57 12 20l-7.5-7.43A5 5 0 1 1 12 6.01a5 5 0 1 1 7.5 6.56" />
  </svg>
);

export const PackageIcon = (props: IconProps) => (
  <svg {...line(1.75)} {...props}>
    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
    <path d="m12 12 8-4.5M12 12v9M12 12 4 7.5" />
  </svg>
);

export const PersonIcon = (props: IconProps) => (
  <svg {...line(1.75)} {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20c0-4 3.5-6 8-6s8 2 8 6" />
  </svg>
);

export const SupportIcon = (props: IconProps) => (
  <svg {...line(1.75)} {...props}>
    <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
    <path d="M4 13h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4v-6ZM20 13h-2a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2v-6Z" />
  </svg>
);

export const SunIcon = (props: IconProps) => (
  <svg {...line(1.9)} {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

export const MoonIcon = (props: IconProps) => (
  <svg {...line(1.9)} {...props}>
    <path d="M20.354 15.354A8.5 8.5 0 0 1 8.646 3.646a8.5 8.5 0 1 0 11.708 11.708Z" />
  </svg>
);

export const MonitorIcon = (props: IconProps) => (
  <svg {...line(1.9)} {...props}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </svg>
);

export const TicketIcon = (props: IconProps) => (
  <svg {...line(1.6)} {...props}>
    <path d="M3 9.2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.2a2.8 2.8 0 0 0 0 5.6V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.2a2.8 2.8 0 0 0 0-5.6Z" />
    <path d="M14 5v2.6M14 10.7v2.6M14 16.4V19" />
  </svg>
);

export const SparkIcon = (props: IconProps) => (
  <svg {...line(1.6)} {...props}>
    <path d="m11 3.5 1.8 5.2 5.2 1.8-5.2 1.8-1.8 5.2-1.8-5.2L4 10.5l5.2-1.8L11 3.5Z" />
    <path d="M18.5 15.5v5M16 18h5" />
  </svg>
);

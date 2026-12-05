import type { SVGProps } from 'react';

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

function Svg({ size = 18, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function IconPlanet(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="5.5" />
      <ellipse cx="12" cy="12" rx="10.5" ry="4" transform="rotate(-24 12 12)" />
    </Svg>
  );
}
export function IconFeed(p: IconProps) {
  return <Svg {...p}><path d="M4 6h16M4 12h10M4 18h14" /></Svg>;
}
export function IconStations(p: IconProps) {
  return <Svg {...p}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M8.2 7.2L10.8 15.8M15.8 7.2L13.2 15.8M8.5 6h7" /></Svg>;
}
export function IconRocket(p: IconProps) {
  return <Svg {...p}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" /><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" /><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" /></Svg>;
}
export function IconCompass(p: IconProps) {
  return <Svg {...p}><circle cx="12" cy="12" r="9" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></Svg>;
}
export function IconCalendar(p: IconProps) {
  return <Svg {...p}><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></Svg>;
}
export function IconFlame(p: IconProps) {
  return <Svg {...p}><path d="M12 22c4.2 0 7-2.9 7-7 0-3.2-2-5.8-3.8-7.7-.4 1.6-1.4 2.5-2.2 2.7.2-2.9-1-6-3-8-1 2.8-5 5.4-5 11 0 5 3.1 9 7 9z" /></Svg>;
}
export function IconTrain(p: IconProps) {
  return <Svg {...p}><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 11h14M9 17l-2 4M15 17l2 4M8.5 14h.01M15.5 14h.01" /></Svg>;
}
export function IconBook(p: IconProps) {
  return <Svg {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></Svg>;
}
export function IconShield(p: IconProps) {
  return <Svg {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></Svg>;
}
export function IconAward(p: IconProps) {
  return <Svg {...p}><circle cx="12" cy="8" r="6" /><path d="M8.5 13.5L7 22l5-3 5 3-1.5-8.5" /></Svg>;
}
export function IconSparkles(p: IconProps) {
  return <Svg {...p}><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" /><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" /></Svg>;
}
export function IconBell(p: IconProps) {
  return <Svg {...p}><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M10 21h4" /></Svg>;
}
export function IconSearch(p: IconProps) {
  return <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" /></Svg>;
}
export function IconMenu(p: IconProps) {
  return <Svg {...p}><path d="M4 7h16M4 12h16M4 17h16" /></Svg>;
}
export function IconClose(p: IconProps) {
  return <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
}
export function IconPlus(p: IconProps) {
  return <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
}
export function IconHeart(p: IconProps) {
  return <Svg {...p}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></Svg>;
}
export function IconArrowUp(p: IconProps) {
  return <Svg {...p}><path d="M12 19V5M5 12l7-7 7 7" /></Svg>;
}
export function IconArrowDown(p: IconProps) {
  return <Svg {...p}><path d="M12 5v14M19 12l-7 7-7-7" /></Svg>;
}
export function IconMessage(p: IconProps) {
  return <Svg {...p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Svg>;
}
export function IconQr(p: IconProps) {
  return <Svg {...p}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM19 14h2v7h-7v-2" /></Svg>;
}
export function IconFlip(p: IconProps) {
  return <Svg {...p}><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" /></Svg>;
}
export function IconPin(p: IconProps) {
  return <Svg {...p}><path d="M12 17v5M9 4h6l1 7 2 2v2H6v-2l2-2 1-7z" /></Svg>;
}
export function IconCheck(p: IconProps) {
  return <Svg {...p}><path d="M4 12l5 5L20 6" /></Svg>;
}
export function IconUpload(p: IconProps) {
  return <Svg {...p}><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></Svg>;
}
export function IconUserPlus(p: IconProps) {
  return <Svg {...p}><circle cx="9" cy="7" r="4" /><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M19 8v6M16 11h6" /></Svg>;
}
export function IconUsers(p: IconProps) {
  return <Svg {...p}><circle cx="9" cy="7" r="3.5" /><path d="M2 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" /><circle cx="17" cy="8" r="2.5" /><path d="M22 20v-1.5a3 3 0 0 0-3-3h-1" /></Svg>;
}
export function IconBookmark(p: IconProps) {
  return <Svg {...p}><path d="M5 3h14v18l-7-5-7 5V3z" /></Svg>;
}
export function IconEdit(p: IconProps) {
  return <Svg {...p}><path d="M12 20h9" /><path d="M16.5 3.5l4 4L7 21H3v-4L16.5 3.5z" /></Svg>;
}
export function IconTrash(p: IconProps) {
  return <Svg {...p}><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15" /></Svg>;
}
export function IconEyeOff(p: IconProps) {
  return <Svg {...p}><path d="M3 3l18 18" /><path d="M9.9 5.1A10.4 10.4 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3.4 4.2M6.1 6.1A18 18 0 0 0 2 12s4 7 10 7a10.4 10.4 0 0 0 4.1-.8" /></Svg>;
}
export function IconLock(p: IconProps) {
  return <Svg {...p}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>;
}
export function IconFlag(p: IconProps) {
  return <Svg {...p}><path d="M4 22V4h13l-2 5 2 5H4" /></Svg>;
}
export function IconSettings(p: IconProps) {
  return <Svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></Svg>;
}
export function IconLogOut(p: IconProps) {
  return <Svg {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Svg>;
}


export function IconSun(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </Svg>
  );
}

export function IconMoon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </Svg>
  );
}

export function IconCamera(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </Svg>
  );
}

/** Brand emblem matching favicon.svg / favicon.ico */
export function BrandLogo({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#090B12" />
      <ellipse cx="32" cy="32" rx="26" ry="9" fill="none" stroke="#3B6BFF" strokeWidth="2.6" transform="rotate(-28 32 32)" />
      <ellipse cx="32" cy="32" rx="26" ry="9" fill="none" stroke="#B855F7" strokeWidth="2.4" transform="rotate(26 32 32)" />
      <ellipse cx="32" cy="32" rx="25" ry="7.5" fill="none" stroke="#16A34A" strokeWidth="2.1" transform="rotate(-6 32 32)" />
      <ellipse cx="32" cy="32" rx="24" ry="8.5" fill="none" stroke="#FF4D4F" strokeWidth="2.1" transform="rotate(52 32 32)" />
      <ellipse cx="32" cy="32" rx="24" ry="8.5" fill="none" stroke="#F5C518" strokeWidth="2.1" transform="rotate(-56 32 32)" />
      <circle cx="32" cy="32" r="13" fill="#FFFFFF" />
      <circle cx="35.5" cy="30.5" r="11.5" fill="#090B12" />
      <circle cx="15" cy="21" r="2.2" fill="#F5C518" />
      <circle cx="49" cy="43" r="2.2" fill="#3B6BFF" />
    </svg>
  );
}

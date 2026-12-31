'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, logout } from '@/lib/auth';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import { useLocale } from '@/i18n/LocaleProvider';
import { MessagesWorkspace } from '@/components/shared/MessagesWorkspace';

// TEMPORARILY DISABLED until the provider support ticket is answered.
const DASHBOARD_CHAT_ENABLED = false;

type RibbonTab =
  | 'profile'
  | 'tests'
  | 'reports'
  | 'growth'
  | 'wallet'
  | 'connections'
  | 'developer';

function RibbonTabIcon({ tab }: { tab: RibbonTab }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      aria-hidden="true"
      focusable="false"
      className="relative -top-0.5 block shrink-0 self-center"
      {...common}
    >
      {tab === 'profile' && (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 21v-1.5a7 7 0 0 1 14 0V21" />
        </>
      )}
      {tab === 'tests' && (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 3.5h6M9 9h6M9 13h6M9 17h3" />
          <path d="m15 16 1.5 1.5L20 14" />
        </>
      )}
      {tab === 'reports' && (
        <>
          <path d="M4 20V4" />
          <path d="M4 20h17" />
          <rect x="7" y="12" width="3" height="6" rx=".5" />
          <rect x="13" y="8" width="3" height="10" rx=".5" />
          <rect x="19" y="5" width="2" height="13" rx=".5" />
        </>
      )}
      {tab === 'growth' && (
        <>
          <path d="m3 17 6-6 4 3 8-9" />
          <path d="M15 5h6v6" />
        </>
      )}
      {tab === 'wallet' && (
        <>
          <rect x="3" y="5" width="18" height="15" rx="2" />
          <path d="M3 9h18" />
          <path d="M16 14h2" />
          <path d="M7 5V3h10v2" />
        </>
      )}
      {tab === 'connections' && (
        <>
          <circle cx="9" cy="8" r="3" />
          <circle cx="18" cy="10" r="2.5" />
          <path d="M3 20v-1a6 6 0 0 1 12 0v1" />
          <path d="M16 16a4.5 4.5 0 0 1 5 4" />
        </>
      )}
      {tab === 'developer' && (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M8 9 5.5 12 8 15M16 9l2.5 3-2.5 3M14 8l-4 8" />
        </>
      )}
    </svg>
  );
}

const RIBBON_ICON_PATHS: Record<string, string[]> = {
  user: ['M20 21a8 8 0 0 0-16 0', 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
  contact: ['M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M20 8v6m-3-3h6'],
  key: ['m21 2-2 2', 'M10.4 13.6a5.5 5.5 0 1 1-7.8-7.8 5.5 5.5 0 0 1 7.8 7.8Z', 'm15 9 6 6-3 3-2-2-2 2-3-3'],
  shield: ['M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z', 'm9 12 2 2 4-4'],
  settings: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8.2l-.1.1h-3.4l-.1-.2a1.7 1.7 0 0 0-1.5-1l-.2.1-2.9-1.7.1-.2a1.7 1.7 0 0 0-.2-1.8l-.1-.1v-3.4l.2-.1a1.7 1.7 0 0 0 1-1.5l-.1-.2 1.7-2.9.2.1a1.7 1.7 0 0 0 1.8-.2l.1-.1h3.4l.1.2a1.7 1.7 0 0 0 1.5 1l.2-.1 2.9 1.7-.1.2a1.7 1.7 0 0 0 .2 1.8l.1.1v3.4Z'],
  bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9', 'M10 21h4'],
  scan: ['M3 7V5a2 2 0 0 1 2-2h2', 'M17 3h2a2 2 0 0 1 2 2v2', 'M21 17v2a2 2 0 0 1-2 2h-2', 'M7 21H5a2 2 0 0 1-2-2v-2', 'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', 'M7.5 19a4.5 4.5 0 0 1 9 0'],
  chart: ['M3 3v18h18', 'M8 16V9', 'M13 16V5', 'M18 16v-4'],
  history: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5l3 2'],
  info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 11v5', 'M12 7h.01'],
  brain: ['M12 18V5', 'M9 5a3 3 0 0 0-6 1 4 4 0 0 0 0 7 3 3 0 0 0 3 5h3', 'M15 5a3 3 0 0 1 6 1 4 4 0 0 1 0 7 3 3 0 0 1-3 5h-3', 'M8 10h1m6 0h1m-8 4h1m6 0h1'],
  graduation: ['M22 10 12 5 2 10l10 5 10-5Z', 'M6 12v5c4 3 8 3 12 0v-5', 'M22 10v6'],
  briefcase: ['M3 7h18v13H3z', 'M8 7V4h8v3', 'M3 12h18', 'M10 12v2h4v-2'],
  building: ['M3 21h18', 'M5 21V5l7-3 7 3v16', 'M9 9h1m4 0h1m-6 4h1m4 0h1m-4 8v-4h2v4'],
  microscope: ['M6 18h12', 'M10 3l4 4-3 3-4-4 3-3Z', 'M13 10l4 4', 'M16 14a5 5 0 0 1-5 5', 'M8 21h8'],
  files: ['M14 2H6a2 2 0 0 0-2 2v14', 'M14 2v6h6', 'M14 2l6 6v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-2'],
  compare: ['M8 3H4v18h4', 'M16 3h4v18h-4', 'M9 8h6m-6 4h6m-6 4h6'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  sun: ['M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'],
  timer: ['M10 2h4', 'M12 14l3-3', 'M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z'],
  note: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z', 'M14 2v6h6', 'M8 13h8m-8 4h5'],
  calendarDay: ['M8 2v4m8-4v4M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z', 'M8 14h3v3H8z'],
  calendarWeek: ['M8 2v4m8-4v4M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z', 'M7 14h10m-10 3h10'],
  calendar: ['M8 2v4m8-4v4M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z'],
  party: ['M5 3l14 18', 'M3 7l4-4 2 6-6-2Z', 'M15 4l5-1-1 5-4-4Z', 'M17 15l4 1-3 3-1-4Z'],
  list: ['M9 6h12M9 12h12M9 18h12', 'M4 6h.01M4 12h.01M4 18h.01'],
  plus: ['M12 5v14m-7-7h14', 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'],
  tags: ['m20 13-7 7-11-11V2h7l11 11Z', 'M7 7h.01'],
  hourglass: ['M5 3h14M5 21h14', 'M7 3c0 5 5 5 5 9s-5 4-5 9', 'M17 3c0 5-5 5-5 9s5 4 5 9'],
  sprout: ['M12 22v-8', 'M12 14C6 14 3 11 3 5c6 0 9 3 9 9Z', 'M12 14c0-6 3-9 9-9 0 6-3 9-9 9Z'],
  check: ['M9 11l3 3L22 4', 'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],
  repeat: ['M17 2l4 4-4 4', 'M3 11V9a3 3 0 0 1 3-3h15', 'M7 22l-4-4 4-4', 'M21 13v2a3 3 0 0 1-3 3H3'],
  target: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z', 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'],
  route: ['M3 6h.01M3 18h.01M21 6h.01', 'M3 6h5a4 4 0 0 1 4 4v4a4 4 0 0 0 4 4h5', 'M17 14l4 4-4 4'],
  book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 6v6l4 2'],
  traffic: ['M12 3 2 21h20L12 3Z', 'M12 9v4m0 4h.01'],
  shuffle: ['m18 14 4 4-4 4', 'M2 18h2a7 7 0 0 0 5-2l6-8a7 7 0 0 1 5-2h2', 'm18 2 4 4-4 4', 'M2 6h2a7 7 0 0 1 5 2'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M20 8v6m-3-3h6'],
  usersRound: ['M18 21a6 6 0 0 0-12 0', 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M20 8a3 3 0 0 1 0 6m2 7a5 5 0 0 0-3-4'],
  globe: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M2 12h20', 'M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z'],
  alarm: ['M12 8v4l3 2', 'M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M5 2 2 5m17-3 3 3'],
  wallet: ['M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14H5a2 2 0 0 1-2-2Z', 'M3 8h18', 'M16 14h.01'],
  receipt: ['M4 2v20l3-2 3 2 2-2 3 2 2-2 3 2V2l-3 2-3-2-2 2-3-2-2 2Z', 'M8 9h8m-8 4h8'],
  card: ['M2 6h20v13H2z', 'M2 10h20', 'M6 15h4'],
  baby: ['M9 12h.01M15 12h.01', 'M10 16s1 1 2 1 2-1 2-1', 'M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M8 4 6 2m10 2 2-2'],
  door: ['M4 22h16', 'M6 22V3l12-1v20', 'M14 12h.01'],
  medical: ['M8 3v3m8-3v3', 'M5 6h14v4a7 7 0 0 1-14 0V6Z', 'M12 17v5m-4 0h8'],
  link: ['M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7', 'M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7'],
  panels: ['M3 3h18v18H3z', 'M9 3v18', 'M14 8h3m-3 4h3'],
  languages: ['M4 5h12M10 3v2m4 0c0 6-4 10-9 12', 'M6 10c2 3 5 5 8 6', 'm14 21 4-10 4 10m-6-4h4'],
  palette: ['M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Z', 'M7 10h.01M11 6h.01M16 8h.01M17 13h.01', 'M12 22a3 3 0 0 1-3-3c0-2 2-3 4-3h2a3 3 0 0 0 0-6'],
  ruler: ['M3 7h18v10H3z', 'M7 7v4m4-4v2m4-2v4m4-4v2'],
  network: ['M12 3v6m0 6v6M5 9h14M5 9l-2 5h6l-2-5Zm14 0-2 5h6l-2-5Z', 'M9 21h6'],
  arrows: ['M7 7h14m-4-4 4 4-4 4', 'M17 17H3m4-4-4 4 4 4'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4', 'M12 15v2'],
  wrench: ['M14 6a6 6 0 0 0-8 8L3 17l4 4 3-3a6 6 0 0 0 8-8l-4 4-4-4 4-4Z'],
  sliders: ['M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3', 'M2 14h4m4-6h4m4 8h4'],
  scroll: ['M8 21h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H8', 'M4 3h4v18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z', 'M11 8h7m-7 4h7'],
  database: ['M3 5c0 2 4 3 9 3s9-1 9-3-4-3-9-3-9 1-9 3Z', 'M3 5v14c0 2 4 3 9 3s9-1 9-3V5', 'M3 12c0 2 4 3 9 3s9-1 9-3'],
  site: ['M3 21h18', 'M5 21V4h14v17', 'M9 8h2m2 0h2M9 12h2m2 0h2M9 16h6'],
  scanReport: ['M3 3v18h18', 'M7 15l4-4 3 3 6-7', 'M16 7h4v4'],
  folder: ['M3 5h7l2 2h9v12H3z', 'M3 9h18'],
  privacy: ['M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z', 'M9 12h6'],
  brand: ['M12 3a9 9 0 1 0 9 9h-9V3Z', 'M16 3v5h5a9 9 0 0 0-5-5Z'],
  failover: ['M7 7h13l-3-3m3 3-3 3', 'M17 17H4l3 3m-3-3 3-3'],
  api: ['M4 7h16M4 17h16M8 3 4 7l4 4m8 0 4 4-4 4'],
  report: ['M5 3h14v18H5z', 'M8 8h8m-8 4h8m-8 4h5'],
  historyList: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5h4', 'M9 17h8'],
  calendarClock: ['M8 2v4m8-4v4M3 10h12', 'M5 4h10a2 2 0 0 1 2 2v4', 'M17 17v-3l2 1', 'M17 22a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z'],
  family: ['M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M2 21v-2a5 5 0 0 1 10 0v2m0-4a5 5 0 0 1 10 0v2'],
  timeCalendar: ['M8 2v4m8-4v4M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z', 'M12 13v3l2 1'],

  chartTrend: ['M3 3v18h18', 'm6 15 4-4 3 3 6-8', 'M15 6h4v4'],
  alarmBell: ['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9', 'M10 21h4', 'M19 3l2 2M5 3 3 5'],
  walletAdd: ['M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14H5a2 2 0 0 1-2-2Z', 'M3 8h18', 'M12 12v5m-2.5-2.5h5'],
  calendarCog: ['M8 2v4m8-4v4M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v7', 'M3 6a2 2 0 0 1 2-2', 'M17 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', 'M17 14v1m0 8v1m-4-4h1m6 0h1'],
  roles: ['M12 3 3 7l9 4 9-4-9-4Z', 'M3 12l9 4 9-4', 'M3 17l9 4 9-4', 'M12 11v10'],
  serviceKey: ['M10 13a5 5 0 1 1 0-7.1 5 5 0 0 1 0 7.1Z', 'm14 10 7 7-3 3-2-2-2 2-3-3', 'M7.5 9.5h.01']

};
function RibbonCommandIcon({ icon, size = 'compact' }: { icon: string; size?: 'compact' | 'large' }) {
  const paths = RIBBON_ICON_PATHS[icon] ?? RIBBON_ICON_PATHS.info;
  // Optical sizing compensates for the different visual density of the large ribbon glyphs.
  const opticalScale =
    size !== 'large'
      ? 1
      : icon === 'chartTrend'
        ? 1.18
        : icon === 'timeCalendar'
          ? 1.14
          : icon === 'calendarDay'
            ? 1.08
            : 1;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size === 'large' ? 40 : 18}
      height={size === 'large' ? 40 : 18}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="inline-flex shrink-0"
    >
      <g transform={`translate(12 12) scale(${opticalScale}) translate(-12 -12)`}>
        {paths.map((d, index) => <path key={index} d={d} />)}
      </g>
    </svg>
  );
}

interface RibbonMenuOption {
  label: string;
  disabled?: boolean;
}

interface RibbonCommand {
  label: string;
  description: string;
  href?: string;
  disabled?: boolean;
  icon?: 'user';
  options?: RibbonMenuOption[];
  audience?: 'general' | 'students' | 'employees' | 'organizations';
}

type RibbonColumn =
  | { kind: 'large'; command: RibbonCommand }
  | { kind: 'compact'; commands: RibbonCommand[] }
  | { kind: 'inline'; commands: RibbonCommand[] };

interface RibbonGroup {
  title: string;
  commands?: RibbonCommand[];
  columns?: RibbonColumn[];
}

const MAX_COMPACT_COMMANDS_PER_COLUMN = 3;


function createCompactColumns(commands: RibbonCommand[]): RibbonColumn[] {
  const columns: RibbonColumn[] = [];
  for (let index = 0; index < commands.length; index += MAX_COMPACT_COMMANDS_PER_COLUMN) {
    columns.push({
      kind: 'compact',
      commands: commands.slice(index, index + MAX_COMPACT_COMMANDS_PER_COLUMN),
    });
  }
  return columns;
}


const RIBBON_COMMAND_ICONS: Record<string, string> = {
  "profile:مشخصات فردی": "user",
  "profile:اطلاعات حساب": "contact",
  "profile:تغییر رمز ورود": "key",
  "profile:حریم خصوصی": "shield",
  "profile:تنظیمات حساب": "settings",
  "profile:اعلان‌ها": "bell",
  "tests:اسکن جامع": "scan",
  "tests:گزارش و نمودار اسکن": "scanReport",
  "tests:سوابق ارزیابی": "history",
  "tests:راهنمای گزارش اسکن": "info",
  "tests:تست عمومی": "brain",
  "tests:دانش‌آموزان و دانشجویان": "graduation",
  "tests:کارمندان و مدیران": "briefcase",
  "tests:کسب‌وکارها و سازمان‌ها": "building",
  "tests:تست تخصصی": "microscope",
  "reports:گزارش‌های من": "files",
  "reports:گزارش جامع": "chart",
  "reports:مقایسه نتایج": "compare",
  "reports:دریافت PDF": "download",
  "growth:برنامه کاری": "timeCalendar",
  "growth:عملکرد": "chartTrend",
  "growth:خلاصه امروز": "sun",
  "growth:کارهای زمان‌دار": "timer",
  "growth:کارهای بدون زمان": "note",
  "growth:نمای روزانه": "calendarDay",
  "growth:نمای هفتگی": "calendarWeek",
  "growth:نمای ماهانه": "calendar",
  "growth:رویدادها و مناسبت‌ها": "party",
  "growth:فهرست کارها": "list",
  "growth:ایجاد کار جدید": "plus",
  "growth:دسته‌بندی و اولویت": "tags",
  "growth:کارهای عقب‌افتاده": "hourglass",
  "growth:عادت‌های من": "sprout",
  "growth:ثبت عملکرد روزانه": "check",
  "growth:برنامه تکرار عادت": "repeat",
  "growth:روند پایبندی": "chartTrend",
  "growth:اهداف من": "target",
  "growth:برنامه هفتگی و ماهانه": "calendarClock",
  "growth:نقشه راه ۹۰ روزه": "route",
  "growth:گزارش روزانه": "report",
  "growth:گزارش هفتگی": "book",
  "growth:زمان و بار کاری": "clock",
  "growth:پیشنهاد زمان‌بندی": "alarm",
  "growth:اولویت‌بندی هوشمند": "traffic",
  "growth:بازبرنامه‌ریزی پس از تأخیر": "shuffle",
  "growth:فضای خانواده": "family",
  "growth:فضای سازمان و تیم": "users",
  "growth:تقویم‌های بیرونی": "timeCalendar",
  "growth:یادآورها و اعلان‌ها": "alarmBell",
  "growth:منطقه زمانی و تنظیمات": "globe",
  "wallet:موجودی کیف پول": "wallet",
  "wallet:افزایش اعتبار": "walletAdd",
  "wallet:تراکنش‌ها": "receipt",
  "wallet:پرداخت‌ها": "card",
  "connections:فرزندان من": "baby",
  "connections:دسترسی والدین": "door",
  "connections:مشاوران": "medical",
  "connections:ارتباطات من": "link",
  "developer:هویت و اطلاعات سایت": "site",
  "developer:زبان و منطقه": "languages",
  "developer:برند و لوگو": "brand",
  "developer:تنظیمات تاریخ": "calendarCog",
  "developer:سقف مصرف API": "api",
  "developer:مسیریابی مدل‌ها": "network",
  "developer:Failover": "failover",
  "developer:نقش‌ها و دسترسی‌ها": "roles",
  "developer:حریم خصوصی": "privacy",
  "developer:کلیدهای سرویس": "serviceKey",
  "developer:حالت تعمیر": "wrench",
  "developer:قابلیت‌های فعال": "sliders",
  "developer:گزارش رویدادها": "scroll",
  "developer:پشتیبان‌گیری": "database",
};

function getRibbonCommandIcon(tab: RibbonTab, label: string) {
  return RIBBON_COMMAND_ICONS[`${tab}:${label}`] ?? 'info';
}

const RIBBON_TABS: { id: RibbonTab; label: string; icon: string }[] = [
  { id: 'profile', label: 'پروفایل', icon: '◉' },
  { id: 'tests', label: 'آزمون‌ها', icon: '✳' },
  { id: 'reports', label: 'گزارش‌ها', icon: '▤' },
  { id: 'growth', label: 'روتین', icon: '↗' },
  { id: 'wallet', label: 'کیف پول', icon: '◈' },
  { id: 'connections', label: 'ارتباطات', icon: '◎' },
  { id: 'developer', label: 'توسعه‌دهنده', icon: '</>' },
];

const RIBBON_GROUPS: Record<RibbonTab, RibbonGroup[]> = {
  profile: [
    {
      title: 'اطلاعات شخصی',
      commands: [
        { label: 'مشخصات فردی', description: 'مشاهده و ویرایش پروفایل', href: '/profile', icon: 'user' },
        { label: 'اطلاعات حساب', description: 'مشاهده اطلاعات حساب', href: '/profile' },
      ],
    },
    {
      title: 'امنیت و حریم خصوصی',
      commands: [
        { label: 'تغییر رمز ورود', description: 'مدیریت روش ورود', disabled: true },
        { label: 'حریم خصوصی', description: 'مدیریت اطلاعات و دسترسی‌ها', disabled: true },
      ],
    },
    {
      title: 'تنظیمات',
      commands: [
        { label: 'تنظیمات حساب', description: 'ترجیحات حساب کاربری', disabled: true },
        { label: 'اعلان‌ها', description: 'مدیریت اعلان‌ها', disabled: true },
      ],
    },
  ],
  tests: [
    {
      title: 'اسکن',
      columns: [
        { kind: 'large', command: { label: 'اسکن جامع', description: 'تحلیل نتایج معتبر قبلی، روندها و پیشنهادهای مبتنی بر شواهد', href: '/assessment/scan' } },
        {
          kind: 'compact',
          commands: [
            { label: 'گزارش و نمودار اسکن', description: 'مشاهده گزارش جامع و روند نتایج', href: '/assessment/scan' },
            { label: 'سوابق ارزیابی', description: 'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها', href: '/assessment/scan' },
            { label: 'راهنمای گزارش اسکن', description: 'راهنمای تفسیر مسئولانه نتایج و محدودیت‌های گزارش', disabled: true },
          ],
        },
      ],
    },
    {
      title: 'آزمون‌ها',
      columns: createCompactColumns([
        { label: 'تست عمومی', description: 'آزمون‌های عمومی برای شناخت و رشد فردی', audience: 'general' },
        { label: 'دانش‌آموزان و دانشجویان', description: 'آزمون‌های تحصیلی، یادگیری و انتخاب مسیر', audience: 'students' },
        { label: 'کارمندان و مدیران', description: 'آزمون‌های توسعه شغلی و مهارت‌های حرفه‌ای', audience: 'employees' },
        { label: 'کسب‌وکارها و سازمان‌ها', description: 'ارزیابی تیم، همکاری و توسعه سازمانی', audience: 'organizations' },
        { label: 'تست تخصصی', description: 'آزمون‌های تخصصی در حال آماده‌سازی', disabled: true },
      ]),
    },
  ],

  reports: [
    {
      title: 'گزارش‌های ارزیابی',
      commands: [
        { label: 'گزارش‌های من', description: 'فهرست گزارش‌های دریافت‌شده', disabled: true },
        { label: 'گزارش جامع', description: 'تحلیل یکپارچه نتایج', disabled: true },
      ],
    },
    {
      title: 'تحلیل و خروجی',
      commands: [
        { label: 'مقایسه نتایج', description: 'بررسی تغییرات ارزیابی‌ها', disabled: true },
        { label: 'دریافت PDF', description: 'خروجی قابل چاپ گزارش', disabled: true },
      ],
    },
  ],
  growth: [
    {
      title: 'عملکرد',
      columns: [
        {
          kind: 'large',
          command: {
            label: 'برنامه کاری',
            description: 'نمای یکپارچه‌ای برای تنظیم و مدیریت برنامه کاری و زمان‌بندی فعالیت‌ها',
            href: '/routine/work',
          },
        },
        {
          kind: 'large',
          command: {
            label: 'عملکرد',
            description: 'نمای یکپارچه‌ای از پیشرفت، کارها و عادت‌های شما',
            href: '/dashboard',
          },
        },
      ],
    },
    {
      title: 'نمای امروز',
      columns: createCompactColumns([
        { label: 'خلاصه امروز', description: 'مرور کارها، عادت‌ها و رویدادهای امروز', disabled: true },
        { label: 'کارهای زمان‌دار', description: 'مشاهده اقدام‌های دارای زمان مشخص', disabled: true },
        { label: 'کارهای بدون زمان', description: 'مرور کارهایی که زمان مشخص ندارند', disabled: true },
      ]),
    },
    {
      title: 'تقویم',
      columns: createCompactColumns([
        { label: 'نمای روزانه', description: 'برنامه و رویدادهای روز', disabled: true },
        { label: 'نمای هفتگی', description: 'مرور برنامه هفتگی', disabled: true },
        { label: 'نمای ماهانه', description: 'مرور تقویم ماهانه', disabled: true },
        { label: 'رویدادها و مناسبت‌ها', description: 'مدیریت رویدادهای شخصی و مناسبت‌ها', disabled: true },
      ]),
    },
    {
      title: 'کارها',
      columns: createCompactColumns([
        { label: 'فهرست کارها', description: 'مدیریت کارها در نمای فهرستی و گروه‌بندی‌شده', href: '/routine/tasks' },
        { label: 'ایجاد کار جدید', description: 'ثبت یک اقدام تازه', disabled: true },
        { label: 'دسته‌بندی و اولویت', description: 'سامان‌دهی کارها بر اساس دسته و اولویت', disabled: true },
        { label: 'کارهای عقب‌افتاده', description: 'مرور کارهای عبورکرده از موعد', disabled: true },
      ]),
    },
    {
      title: 'عادت‌ها',
      columns: createCompactColumns([
        { label: 'عادت‌های من', description: 'ساخت و مدیریت عادت‌های شخصی', disabled: true },
        { label: 'ثبت عملکرد روزانه', description: 'ثبت انجام، انجام ناقص یا استراحت', disabled: true },
        { label: 'برنامه تکرار عادت', description: 'تنظیم روزها و دفعات تکرار', disabled: true },
        { label: 'روند پایبندی', description: 'مشاهده روند اجرای عادت‌ها', disabled: true },
      ]),
    },
    {
      title: 'اهداف و برنامه‌ها',
      columns: createCompactColumns([
        { label: 'اهداف من', description: 'تعریف و پیگیری هدف‌های شخصی', disabled: true },
        { label: 'برنامه هفتگی و ماهانه', description: 'تبدیل هدف‌ها به برنامه‌های بازه‌ای', disabled: true },
        { label: 'نقشه راه ۹۰ روزه', description: 'مسیر پیشنهادی رشد فردی', disabled: true },
      ]),
    },
    {
      title: 'آمار و گزارش',
      columns: createCompactColumns([
        { label: 'گزارش روزانه', description: 'مرور اقدام‌ها و پیشرفت امروز', disabled: true },
        { label: 'گزارش هفتگی', description: 'بررسی روند هفته', disabled: true },
        { label: 'زمان و بار کاری', description: 'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت', disabled: true },
      ]),
    },
    {
      title: 'برنامه‌ریزی هوشمند',
      columns: createCompactColumns([
        { label: 'پیشنهاد زمان‌بندی', description: 'پیشنهاد زمان مناسب برای کارها', disabled: true },
        { label: 'اولویت‌بندی هوشمند', description: 'پیشنهاد اولویت بر اساس هدف و موعد', disabled: true },
        { label: 'بازبرنامه‌ریزی پس از تأخیر', description: 'پیشنهاد اصلاح برنامه پس از تغییر شرایط', disabled: true },
      ]),
    },
    {
      title: 'خانواده و تیم',
      columns: createCompactColumns([
        { label: 'فضای خانواده', description: 'برنامه‌ریزی مشترک با اعضای خانواده', disabled: true },
        { label: 'فضای سازمان و تیم', description: 'مدیریت کارهای مشترک تیمی', disabled: true },
      ]),
    },
    {
      title: 'اتصال‌ها و تنظیمات',
      columns: createCompactColumns([
        { label: 'تقویم‌های بیرونی', description: 'اتصال کنترل‌شده به تقویم‌های دیگر', disabled: true },
        { label: 'یادآورها و اعلان‌ها', description: 'تنظیم زمان و شیوه یادآوری', disabled: true },
        { label: 'منطقه زمانی و تنظیمات', description: 'مدیریت تقویم، منطقه زمانی و ترجیحات', disabled: true },
      ]),
    },
  ],
  wallet: [
    {
      title: 'اعتبار حساب',
      commands: [
        { label: 'موجودی کیف پول', description: 'مشاهده اعتبار حساب', disabled: true },
        { label: 'افزایش اعتبار', description: 'شارژ کیف پول', disabled: true },
      ],
    },
    {
      title: 'سوابق مالی',
      commands: [
        { label: 'تراکنش‌ها', description: 'تاریخچه و جزئیات تراکنش‌ها', disabled: true },
        { label: 'پرداخت‌ها', description: 'سوابق خرید خدمات', disabled: true },
      ],
    },
  ],
  connections: [
    {
      title: 'خانواده',
      commands: [
        { label: 'فرزندان من', description: 'مدیریت پروفایل فرزندان', href: '/children' },
        { label: 'دسترسی والدین', description: 'مدیریت دسترسی‌های خانوادگی', disabled: true },
      ],
    },
    {
      title: 'شبکه ارتباطی',
      commands: [
        { label: 'مشاوران', description: 'ارتباط با متخصصان', disabled: true },
        { label: 'ارتباطات من', description: 'مدیریت ارتباطات', disabled: true },
      ],
    },
  ],
  developer: [
    {
      title: 'تنظیمات عمومی سایت',
      columns: [
        { kind: 'large', command: { label: 'هویت و اطلاعات سایت', description: 'مدیریت اطلاعات پایه و هویت توکپا', disabled: true } },
        { kind: 'large', command: { label: 'زبان و منطقه', description: 'زبان پیش‌فرض و تنظیمات منطقه‌ای', disabled: true } },
        { kind: 'large', command: { label: 'برند و لوگو', description: 'تنظیمات هویت بصری سایت', disabled: true } },
        { kind: 'large', command: { label: 'تنظیمات تاریخ', description: 'قالب تاریخ و منطقه زمانی', disabled: true } },
      ],
    },
    {
      title: 'هوش مصنوعی و ارائه‌دهندگان',
      columns: [
        {
          kind: 'compact',
          commands: [
            { label: 'سقف مصرف API', description: 'کنترل بودجه و محدودیت مصرف', disabled: true },
            { label: 'مسیریابی مدل‌ها', description: 'تنظیم مسیریابی وظیفه‌محور', disabled: true },
            { label: 'Failover', description: 'مدیریت جایگزینی هنگام اختلال', disabled: true },
          ],
        },
      ],
    },
    {
      title: 'امنیت و دسترسی',
      columns: [
        {
          kind: 'compact',
          commands: [
            { label: 'نقش‌ها و دسترسی‌ها', description: 'مدیریت سطح دسترسی کاربران', disabled: true },
            { label: 'حریم خصوصی', description: 'سیاست نگهداری و حذف اطلاعات', disabled: true },
            { label: 'کلیدهای سرویس', description: 'مدیریت امن کلیدهای API در Backend', disabled: true },
          ],
        },
      ],
    },
    {
      title: 'عملیات و نگهداری',
      columns: [
        {
          kind: 'compact',
          commands: [
            { label: 'حالت تعمیر', description: 'مدیریت حالت نگهداری سایت', disabled: true },
            { label: 'قابلیت‌های فعال', description: 'مدیریت Feature Flags', disabled: true },
            { label: 'گزارش رویدادها', description: 'مشاهده رویدادها و خطاهای سیستم', disabled: true },
          ],
        },
        {
          kind: 'large',
          command: { label: 'پشتیبان‌گیری', description: 'وضعیت نسخه‌های پشتیبان', disabled: true },
        },
      ],
    },
  ],
};

for (const groups of Object.values(RIBBON_GROUPS)) {
  for (const group of groups) {
    for (const column of group.columns ?? []) {
      if (column.kind === 'compact' && column.commands.length > MAX_COMPACT_COMMANDS_PER_COLUMN) {
        throw new Error(`Ribbon compact column "${group.title}" exceeds the maximum of ${MAX_COMPACT_COMMANDS_PER_COLUMN} commands.`);
      }
    }
  }
}

const EN_TEXT: Record<string, string> = {
  'پروفایل': 'Profile',
  'آزمون‌ها': 'Assessments',
  'گزارش‌ها': 'Reports',
  'روتین': 'Routine',
  'کیف پول': 'Wallet',
  'ارتباطات': 'Connections',
  'توسعه‌دهنده': 'Developer',
  'تنظیمات عمومی سایت': 'General Site Settings',
  'هوش مصنوعی و ارائه‌دهندگان': 'AI & Providers',
  'امنیت و دسترسی': 'Security & Access',
  'عملیات و نگهداری': 'Operations & Maintenance',
  'هویت و اطلاعات سایت': 'Site Identity & Information',
  'زبان و منطقه': 'Language & Region',
  'برند و لوگو': 'Brand & Logo',
  'تنظیمات تاریخ': 'Date Settings',
  'ارائه‌دهنده و مدل': 'Provider & Model',
  'سقف مصرف API': 'API Usage Limits',
  'مسیریابی مدل‌ها': 'Model Routing',
  'سیاست نشست و ورود': 'Session & Sign-in Policy',
  'نقش‌ها و دسترسی‌ها': 'Roles & Permissions',
  'کلیدهای سرویس': 'Service Keys',
  'سلامت سرویس‌ها': 'Service Health',
  'حالت تعمیر': 'Maintenance Mode',
  'قابلیت‌های فعال': 'Feature Flags',
  'گزارش رویدادها': 'Event Logs',
  'پشتیبان‌گیری': 'Backups',
  'مدیریت اطلاعات پایه و هویت توکپا': 'Manage Tookepa identity and basic information',
  'زبان پیش‌فرض و تنظیمات منطقه‌ای': 'Default language and regional settings',
  'تنظیمات هویت بصری سایت': 'Manage the visual identity of the site',
  'قالب تاریخ و منطقه زمانی': 'Date format and time zone',
  'مدیریت Provider و مدل فعال': 'Manage the active provider and model',
  'کنترل بودجه و محدودیت مصرف': 'Control API budget and usage limits',
  'تنظیم مسیریابی وظیفه‌محور': 'Configure task-based model routing',
  'مدیریت جایگزینی هنگام اختلال': 'Manage failover during provider outages',
  'مدیریت سیاست‌های احراز هویت': 'Manage authentication policies',
  'مدیریت سطح دسترسی کاربران': 'Manage user access levels',
  'سیاست نگهداری و حذف اطلاعات': 'Data retention and deletion policies',
  'مدیریت امن کلیدهای API در Backend': 'Secure API key management in the backend',
  'وضعیت سرویس‌ها و وابستگی‌ها': 'Service and dependency health',
  'مدیریت حالت نگهداری سایت': 'Manage site maintenance mode',
  'مدیریت Feature Flags': 'Manage feature flags',
  'مشاهده رویدادها و خطاهای سیستم': 'View system events and errors',
  'وضعیت نسخه‌های پشتیبان': 'Backup status',
  'اطلاعات شخصی': 'Personal Information',
  'امنیت و حریم خصوصی': 'Security & Privacy',
  'تنظیمات': 'Settings',
  'ارزیابی‌های شناختی': 'Cognitive Assessments',
  'شناخت شخصیت و علاقه': 'Personality & Interests',
  'توانمندی‌ها': 'Skills & Abilities',
  'گزارش‌های ارزیابی': 'Assessment Reports',
  'تحلیل و خروجی': 'Analysis & Export',
  'برنامه‌ریزی': 'Planning',
  'پیگیری پیشرفت': 'Progress Tracking',
  'اعتبار حساب': 'Account Balance',
  'سوابق مالی': 'Transaction History',
  'خانواده': 'Family',
  'شبکه ارتباطی': 'My Network',
  'مشخصات فردی': 'Personal Details',
  'اطلاعات حساب': 'Account Information',
  'تغییر رمز ورود': 'Change Sign-in Method',
  'حریم خصوصی': 'Privacy',
  'تنظیمات حساب': 'Account Settings',
  'اعلان‌ها': 'Notifications',
  'هوش شناختی IQ': 'Cognitive Ability (IQ)',
  'هوش هیجانی EQ': 'Emotional Intelligence (EQ)',
  'شخصیت‌شناسی': 'Personality Profile',
  'علایق شغلی RIASEC': 'Career Interests (RIASEC)',
  'توانایی‌ها و مهارت‌ها': 'Skills & Abilities',
  'ارزش‌های کاری': 'Work Values',
  'گزارش‌های من': 'My Reports',
  'گزارش جامع': 'Comprehensive Report',
  'مقایسه نتایج': 'Compare Results',
  'دریافت PDF': 'Export PDF',
  'نقشه راه ۹۰ روزه': '90-Day Roadmap',
  'برنامه روزانه': 'Daily Plan',
  'عادت‌ها': 'Habits',
  'روند پیشرفت': 'Progress Overview',
  'موجودی کیف پول': 'Wallet Balance',
  'افزایش اعتبار': 'Add Funds',
  'تراکنش‌ها': 'Transactions',
  'پرداخت‌ها': 'Payments',
  'فرزندان من': 'My Children',
  'دسترسی والدین': 'Parent Access',
  'مشاوران': 'Specialists',
  'ارتباطات من': 'My Connections',
  'گفتگوها': 'Chats',
  'صندوق گفتگوها': 'Message inbox',
  'گفتگوی جدید': 'New conversation',
  'گفتگو با کارشناسان توکپا': 'Chat with Tookepa experts',
  'شروع گفتگو با یک کارشناس': 'Start a conversation with an expert',
  'فضای کاری هوشمند رشد و ارتباط': 'Intelligent Growth & Connection Workspace',
  'حساب کاربری': 'My Account',
  'بخش‌های اصلی داشبورد': 'Main Workspace Sections',
  'پروفایل کاربری': 'My Profile',
  'داشبورد': 'Dashboard',
  'مشاهده و ویرایش پروفایل': 'View and edit your profile',
  'مشاهده اطلاعات حساب': 'View account information',
  'مدیریت روش ورود': 'Manage your sign-in method',
  'مدیریت اطلاعات و دسترسی‌ها': 'Manage information and access',
  'ترجیحات حساب کاربری': 'Account preferences',
  'مدیریت اعلان‌ها': 'Manage notifications',
  'ارزیابی توانایی‌های شناختی': 'Assess cognitive abilities',
  'شناخت و مدیریت هیجان‌ها': 'Understand and manage emotions',
  'شناخت ویژگی‌های شخصیتی': 'Explore personality traits',
  'شناخت علایق و محیط کاری مناسب': 'Explore career interests and work environments',
  'ارزیابی توانمندی‌های فردی': 'Assess personal capabilities',
  'شناخت اولویت‌های شغلی': 'Identify work priorities',
  'فهرست گزارش‌های دریافت‌شده': 'Browse your available reports',
  'تحلیل یکپارچه نتایج': 'Explore your integrated results',
  'بررسی تغییرات ارزیابی‌ها': 'Compare assessment results',
  'خروجی قابل چاپ گزارش': 'Export a printable report',
  'مسیر پیشنهادی رشد فردی': 'Your suggested personal growth path',
  'برنامه اقدام روزانه': 'Plan your daily actions',
  'ساخت و پیگیری عادت‌ها': 'Build and track habits',
  'بررسی میزان تحقق اهداف': 'Review progress toward your goals',
  'مشاهده اعتبار حساب': 'View your account balance',
  'شارژ کیف پول': 'Add funds to your wallet',
  'تاریخچه و جزئیات تراکنش‌ها': 'Review transaction history',
  'سوابق خرید خدمات': 'View service payments',
  'مدیریت پروفایل فرزندان': 'Manage child profiles',
  'مدیریت دسترسی‌های خانوادگی': 'Manage family access',
  'ارتباط با متخصصان': 'Connect with specialists',
  'مدیریت ارتباطات': 'Manage your connections',
};

type AssessmentAudience = 'general' | 'students' | 'employees' | 'organizations';

function AssessmentAudienceCards({ audience, locale, direction }: { audience: AssessmentAudience; locale: string; direction: 'rtl' | 'ltr' }) {
  const copy = {
    fa: {
      generalTitle: 'آزمون‌های عمومی', generalIntro: 'برای شناخت بهتر خود، توانایی‌ها، علایق و مسیر رشد فردی.',
      studentsTitle: 'آزمون‌های دانش‌آموزان و دانشجویان', studentsIntro: 'ابزارهایی برای شناخت توانایی‌ها، سبک یادگیری و انتخاب مسیر تحصیلی.',
      employeesTitle: 'آزمون‌های کارمندان و مدیران', employeesIntro: 'برای توسعه مهارت‌های فردی، حرفه‌ای و مدیریتی در محیط کار.',
      organizationsTitle: 'ارزیابی‌های کسب‌وکارها و سازمان‌ها', organizationsIntro: 'برای شناخت ظرفیت تیم‌ها و برنامه‌ریزی توسعه سازمانی.',
      about: 'درباره آزمون', start: 'شروع آزمون', share: 'اشتراک‌گذاری', planned: 'در حال آماده‌سازی', available: 'فعال', close: 'بستن',
      active: 'آزمون فعال', disabled: 'این آزمون هنوز برای اجرا آماده نشده است.',
      general: [
        ['هوش هیجانی (EQ)', 'شناخت و درک هیجان‌ها و نحوه مدیریت آن‌ها.', 'heart', true],
        ['علایق شغلی (RIASEC)', 'شناخت علایق در شش بُعد هالند و مسیرهای شغلی مرتبط.', 'jobBriefcase', true],
        ['شخصیت و خودشناسی', 'شناخت الگوهای شخصیتی و ترجیحات فردی.', 'userSearch', true],
        ['هوش و توانایی شناختی (IQ)', 'بررسی استدلال و توانایی‌های شناختی با ابزار معتبر.', 'brainProfile', true],
        ['ارتباطات و مهارت‌های اجتماعی', 'شناخت سبک تعامل، همدلی و مهارت ارتباطی.', 'peopleNetwork', true],
        ['تمرکز و توجه', 'بررسی توجه، تمرکز و برخی کارکردهای اجرایی.', 'focus', true],
        ['بهزیستی و مدیریت استرس', 'شناخت وضعیت بهزیستی و شیوه مواجهه با فشار روانی.', 'leaf', true],
      ],
      students: [
        ['استعداد تحصیلی و انتخاب رشته', 'شناخت زمینه‌های توانمندی و علایق تحصیلی.', 'graduation', true],
        ['سبک یادگیری و مهارت مطالعه', 'شناخت ترجیحات یادگیری و عادت‌های مطالعه.', 'book', true],
        ['حافظه و تمرکز تحصیلی', 'بررسی مهارت‌های مرتبط با یادگیری و توجه.', 'brain', true],
        ['مدیریت امتحان و اضطراب تحصیلی', 'شناخت عوامل فشار در موقعیت‌های ارزیابی.', 'clipboardAlert', true],
        ['توانایی شناختی و استدلال', 'آشنایی با توانایی‌های استدلالی و شناختی.', 'puzzle', true],
        ['علایق شغلی و مسیر آینده', 'کشف علایق شغلی برای برنامه‌ریزی آینده.', 'jobBriefcase', true],
      ],
      employees: [
        ['شخصیت و سبک کاری', 'شناخت ترجیحات رفتاری و سبک فعالیت حرفه‌ای.', 'userSearch', true],
        ['مدیریت زمان و بهره‌وری', 'شناخت الگوهای مدیریت زمان و انجام کارها.', 'clock', true],
        ['هوش هیجانی در محیط کار', 'شناخت مهارت‌های هیجانی در تعاملات شغلی.', 'heart', true],
        ['رهبری و تصمیم‌گیری', 'بررسی رویکردهای رهبری و تصمیم‌گیری.', 'leadership', true],
        ['کار تیمی و حل تعارض', 'شناخت شیوه همکاری و مواجهه با اختلاف‌نظر.', 'users', true],
        ['فرسودگی شغلی و بازیابی', 'شناخت فشارهای شغلی و الگوهای بازیابی انرژی.', 'batteryLow', true],
      ],
      organizations: [
        ['ظرفیت و توانمندی تیم', 'نمای کلی ظرفیت‌ها و ترکیب توانمندی‌های تیم.', 'users', true],
        ['سبک همکاری کارکنان', 'شناخت ترجیحات همکاری و تعامل در تیم.', 'handshake', true],
        ['رهبری و اثربخشی مدیران', 'بازخورد توسعه‌ای درباره مهارت‌های مدیریتی.', 'leadership', true],
        ['فرهنگ و سلامت سازمانی', 'بررسی تجربه همکاری و فضای سازمان.', 'building', true],
        ['نیازسنجی آموزشی', 'شناسایی حوزه‌های اولویت‌دار برای یادگیری.', 'book', true],
        ['شکاف مهارتی سازمان', 'شناسایی فاصله مهارت‌های موجود و موردنیاز.', 'chart', true],
      ],
    },
    en: {
      generalTitle: 'General assessments', generalIntro: 'Explore your strengths, interests, wellbeing and personal growth.',
      studentsTitle: 'Student assessments', studentsIntro: 'Tools for learning, academic strengths and future pathways.',
      employeesTitle: 'Employee and manager assessments', employeesIntro: 'Explore professional, leadership and workplace skills.',
      organizationsTitle: 'Business and organization assessments', organizationsIntro: 'Understand team capabilities and organizational development needs.',
      about: 'About this test', start: 'Start assessment', share: 'Share', planned: 'Coming soon', available: 'Active', close: 'Close',
      active: 'Active assessment', disabled: 'This assessment is not ready to take yet.',
      general: [
        ['Emotional intelligence (EQ)', 'Explore emotional awareness and regulation.', 'heart', true],
        ['Career interests (RIASEC)', 'Explore six Holland interest dimensions and career themes.', 'jobBriefcase', true],
        ['Personality and self-discovery', 'Explore personality patterns and preferences.', 'userSearch', true],
        ['IQ and cognitive ability', 'Explore reasoning and cognitive abilities with a validated tool.', 'brainProfile', true],
        ['Social and communication skills', 'Explore interaction, empathy and communication.', 'peopleNetwork', true],
        ['Attention and focus', 'Explore attention, focus and executive skills.', 'focus', true],
        ['Wellbeing and stress', 'Explore wellbeing and responses to stress.', 'leaf', true],
      ],
      students: [
        ['Academic aptitude and pathways', 'Explore academic strengths and interests.', 'graduation', true],
        ['Learning style and study skills', 'Explore learning preferences and study habits.', 'book', true],
        ['Memory and academic focus', 'Explore learning-related memory and attention.', 'brain', true],
        ['Exam stress and anxiety', 'Explore responses to assessment pressure.', 'clipboardAlert', true],
        ['Cognitive reasoning', 'Explore reasoning and cognitive abilities.', 'puzzle', true],
        ['Career interests and future pathways', 'Explore career interests for future planning.', 'jobBriefcase', true],
      ],
      employees: [
        ['Personality and work style', 'Explore professional behavior and work preferences.', 'userSearch', true],
        ['Time management and productivity', 'Explore time-management and work patterns.', 'clock', true],
        ['Emotional intelligence at work', 'Explore emotional skills in workplace interactions.', 'heart', true],
        ['Leadership and decision-making', 'Explore leadership and decision approaches.', 'leadership', true],
        ['Teamwork and conflict resolution', 'Explore collaboration and conflict approaches.', 'users', true],
        ['Burnout and recovery', 'Explore workplace strain and recovery patterns.', 'batteryLow', true],
      ],
      organizations: [
        ['Team capability profile', 'Understand team strengths and capability mix.', 'users', true],
        ['Employee collaboration', 'Explore collaboration and interaction preferences.', 'handshake', true],
        ['Leadership effectiveness', 'Developmental feedback on leadership skills.', 'leadership', true],
        ['Organizational culture and wellbeing', 'Explore collaboration climate and organizational experience.', 'building', true],
        ['Learning needs analysis', 'Identify priority areas for learning and development.', 'book', true],
        ['Organizational skills gap', 'Identify gaps between current and required skills.', 'chart', true],
      ],
    },
    ar: {
      generalTitle: 'الاختبارات العامة', generalIntro: 'اكتشف قدراتك واهتماماتك ورفاهك ومسارات نموك.',
      studentsTitle: 'اختبارات الطلاب', studentsIntro: 'أدوات للتعلم والقدرات الدراسية واختيار المسار المستقبلي.',
      employeesTitle: 'اختبارات الموظفين والمديرين', employeesIntro: 'استكشف المهارات المهنية والقيادية ومهارات العمل.',
      organizationsTitle: 'اختبارات الشركات والمؤسسات', organizationsIntro: 'افهم قدرات الفرق واحتياجات التطوير المؤسسي.',
      about: 'حول الاختبار', start: 'ابدأ الاختبار', share: 'مشاركة', planned: 'قريباً', available: 'نشط', close: 'إغلاق',
      active: 'اختبار نشط', disabled: 'هذا الاختبار غير جاهز للتنفيذ بعد.',
      general: [
        ['الذكاء العاطفي (EQ)', 'استكشف الوعي بالعواطف وتنظيمها.', 'heart', true],
        ['الميول المهنية (RIASEC)', 'استكشف أبعاد هولاند الستة والميول المهنية.', 'jobBriefcase', true],
        ['الشخصية واكتشاف الذات', 'استكشف أنماط الشخصية والتفضيلات.', 'userSearch', true],
        ['الذكاء والقدرات المعرفية (IQ)', 'استكشف الاستدلال والقدرات المعرفية بأداة موثوقة.', 'brainProfile', true],
        ['التواصل والمهارات الاجتماعية', 'استكشف التفاعل والتعاطف والتواصل.', 'peopleNetwork', true],
        ['الانتباه والتركيز', 'استكشف الانتباه والتركيز والوظائف التنفيذية.', 'focus', true],
        ['الرفاه وإدارة التوتر', 'استكشف الرفاه وأساليب التعامل مع الضغط.', 'leaf', true],
      ],
      students: [
        ['الاستعداد الأكاديمي والتخصص', 'استكشف القدرات والاهتمامات الدراسية.', 'graduation', true],
        ['أسلوب التعلم ومهارات الدراسة', 'استكشف تفضيلات التعلم وعادات الدراسة.', 'book', true],
        ['الذاكرة والتركيز الدراسي', 'استكشف الذاكرة والانتباه المرتبطين بالتعلم.', 'brain', true],
        ['قلق الاختبارات', 'استكشف الاستجابة لضغوط التقييم.', 'clipboardAlert', true],
        ['الاستدلال المعرفي', 'استكشف مهارات الاستدلال والقدرات المعرفية.', 'puzzle', true],
        ['الميول المهنية والمسار المستقبلي', 'اكتشف الميول المهنية للتخطيط للمستقبل.', 'jobBriefcase', true],
      ],
      employees: [
        ['الشخصية وأسلوب العمل', 'استكشف السلوك المهني وتفضيلات العمل.', 'userSearch', true],
        ['إدارة الوقت والإنتاجية', 'استكشف أنماط إدارة الوقت والعمل.', 'clock', true],
        ['الذكاء العاطفي في العمل', 'استكشف المهارات العاطفية في بيئة العمل.', 'heart', true],
        ['القيادة واتخاذ القرار', 'استكشف أساليب القيادة واتخاذ القرار.', 'leadership', true],
        ['العمل الجماعي وحل النزاعات', 'استكشف التعاون والتعامل مع الخلاف.', 'users', true],
        ['الاحتراق الوظيفي والتعافي', 'استكشف ضغوط العمل وأنماط استعادة الطاقة.', 'batteryLow', true],
      ],
      organizations: [
        ['قدرات الفريق', 'افهم نقاط القوة ومزيج قدرات الفريق.', 'users', true],
        ['تعاون الموظفين', 'استكشف تفضيلات التعاون والتفاعل.', 'handshake', true],
        ['فاعلية القيادة', 'تغذية راجعة تطويرية حول مهارات القيادة.', 'leadership', true],
        ['الثقافة والرفاه المؤسسي', 'استكشف مناخ التعاون وتجربة العمل.', 'building', true],
        ['تحليل الاحتياجات التدريبية', 'حدد أولويات التعلم والتطوير.', 'book', true],
        ['فجوة المهارات المؤسسية', 'حدد الفجوات بين المهارات الحالية والمطلوبة.', 'chart', true],
      ],
    },
    zh: {
      generalTitle: '通用测评', generalIntro: '了解自身优势、兴趣、幸福感与个人成长方向。',
      studentsTitle: '学生测评', studentsIntro: '探索学习能力、学业优势与未来发展方向。',
      employeesTitle: '员工与管理者测评', employeesIntro: '了解职业能力、领导力与职场技能。',
      organizationsTitle: '企业与组织测评', organizationsIntro: '了解团队能力与组织发展需求。',
      about: '测评介绍', start: '开始测评', share: '分享', planned: '筹备中', available: '已启用', close: '关闭',
      active: '当前可用', disabled: '此测评目前尚未开放。',
      general: [
        ['情绪智力（EQ）', '了解情绪觉察与情绪管理能力。', 'heart', true],
        ['职业兴趣（RIASEC）', '探索霍兰德六种兴趣维度与职业主题。', 'jobBriefcase', true],
        ['人格与自我探索', '了解人格模式与个人偏好。', 'userSearch', true],
        ['智力与认知能力（IQ）', '通过经过验证的工具探索推理与认知能力。', 'brainProfile', true],
        ['社交与沟通能力', '了解互动、共情与沟通方式。', 'peopleNetwork', true],
        ['注意力与专注力', '了解注意力、专注力与执行能力。', 'focus', true],
        ['幸福感与压力管理', '了解幸福感及应对压力的方式。', 'leaf', true],
      ],
      students: [
        ['学业能力与专业选择', '探索学业优势与兴趣。', 'graduation', true],
        ['学习方式与学习技能', '了解学习偏好与学习习惯。', 'book', true],
        ['记忆与学习专注', '了解与学习相关的记忆和注意力。', 'brain', true],
        ['考试压力与焦虑', '了解面对测评压力时的反应。', 'clipboardAlert', true],
        ['认知推理能力', '探索推理与认知能力。', 'puzzle', true],
        ['职业兴趣与未来方向', '探索职业兴趣并规划未来。', 'jobBriefcase', true],
      ],
      employees: [
        ['人格与工作风格', '了解职业行为模式与工作偏好。', 'userSearch', true],
        ['时间管理与效率', '了解时间管理与工作模式。', 'clock', true],
        ['职场情绪智力', '了解职场互动中的情绪技能。', 'heart', true],
        ['领导力与决策', '探索领导方式与决策风格。', 'leadership', true],
        ['团队合作与冲突解决', '了解协作与处理分歧的方式。', 'users', true],
        ['职业倦怠与恢复', '了解工作压力与精力恢复模式。', 'batteryLow', true],
      ],
      organizations: [
        ['团队能力画像', '了解团队优势与能力组合。', 'users', true],
        ['员工协作方式', '了解协作与互动偏好。', 'handshake', true],
        ['领导效能', '提供领导技能方面的发展性反馈。', 'leadership', true],
        ['组织文化与福祉', '了解协作氛围与组织体验。', 'building', true],
        ['培训需求分析', '识别学习与发展的优先领域。', 'book', true],
        ['组织技能差距', '识别现有技能与所需技能之间的差距。', 'chart', true],
      ],
    },
  } as const;
  const words = copy[locale as keyof typeof copy] ?? copy.en;
  const title = audience === 'general' ? words.generalTitle : audience === 'students' ? words.studentsTitle : audience === 'employees' ? words.employeesTitle : words.organizationsTitle;
  const intro = audience === 'general' ? words.generalIntro : audience === 'students' ? words.studentsIntro : audience === 'employees' ? words.employeesIntro : words.organizationsIntro;
  const items = words[audience];
  const [selectedTest, setSelectedTest] = useState<{ name: string; description: string; active: boolean; purpose: string; insight: string; goalImpact: string; style: string } | null>(null);
  const detailLabels = {
    fa: ['هدف آزمون چیست؟', 'این آزمون چه چیزی درباره شما روشن می‌کند؟', 'چه کمکی به رسیدن به اهداف می‌کند؟'],
    en: ['What is the purpose?', 'What can this help us understand about you?', 'How can it support your goals?'],
    ar: ['ما هدف هذا الاختبار؟', 'ماذا يساعدنا على فهمه عنك؟', 'كيف يدعم تحقيق أهدافك؟'],
    zh: ['测评目的是什么？', '它能帮助我们了解你的哪些方面？', '它如何帮助你实现目标？'],
  } as const;
  const detailCopy = {
    fa: [
      ['شناخت احساسات، تشخیص آن‌ها و شیوه مدیریت واکنش‌های هیجانی.', 'میزان آگاهی هیجانی، همدلی و الگوی واکنش شما در موقعیت‌های مختلف.', 'برای بهبود ارتباط‌ها، مدیریت فشار و انتخاب رفتارهای سنجیده‌تر در مسیر اهداف.'],
      ['پیدا کردن حوزه‌های کاری و فعالیت‌هایی که با علاقه‌های شما هماهنگ‌ترند.', 'موضوعات و محیط‌هایی که به آن‌ها گرایش دارید و نوع فعالیت‌هایی که برایتان جذاب‌تر است.', 'برای محدود کردن گزینه‌های شغلی، انتخاب مسیر مناسب‌تر و برنامه‌ریزی مهارت‌آموزی.'],
      ['شناخت ترجیحات و الگوهای نسبتاً پایدار رفتاری و شیوه برخورد شما با موقعیت‌ها.', 'ویژگی‌ها، ترجیحات و زمینه‌هایی که ممکن است در تصمیم‌ها و تعامل‌های شما اثر بگذارند.', 'برای تعیین هدف‌های واقع‌بینانه، انتخاب روش مناسب پیشرفت و شناخت نقاط قوت و زمینه‌های قابل رشد.'],
      ['بررسی برخی توانایی‌های شناختی مانند استدلال، حل مسئله و تشخیص الگو.', 'نمایی از عملکرد شما در تکلیف‌های شناختی؛ نتیجه به‌تنهایی تعریف‌کننده هوش یا ارزش فرد نیست.', 'برای شناخت شیوه مواجهه با مسئله و انتخاب راهبردهای یادگیری و حل مسئله متناسب‌تر.'],
      ['شناخت شیوه برقراری ارتباط، تعامل با دیگران و مهارت‌های اجتماعی.', 'الگوهای ارتباطی، همدلی، بیان خواسته‌ها و واکنش شما در تعامل‌های اجتماعی.', 'برای بهبود رابطه‌ها، همکاری مؤثرتر و پیگیری هدف‌هایی که به ارتباط با دیگران وابسته‌اند.'],
      ['بررسی توانایی حفظ توجه، تمرکز و مدیریت حواس‌پرتی در فعالیت‌ها.', 'شرایطی که تمرکز شما بهتر عمل می‌کند و موقعیت‌هایی که ممکن است توجه را دشوار کنند.', 'برای انتخاب روش مطالعه و کار، کاهش عوامل مزاحم و طراحی برنامه‌های عملی‌تر.'],
      ['بررسی حال عمومی، تعادل روانی و شیوه مواجهه با فشارهای روزمره.', 'منابع فشار، عوامل کمک‌کننده به حال بهتر و راه‌های معمول کنار آمدن با دشواری‌ها.', 'برای انتخاب عادت‌های مراقبت از خود و هدف‌های کوچک و پایدار برای بهبود کیفیت زندگی.'],
      ['شناخت توانمندی‌ها و علاقه‌های درسی برای بررسی گزینه‌های تحصیلی.', 'درس‌ها و زمینه‌هایی که با علاقه‌ها و توانمندی‌های گزارش‌شده شما هماهنگی بیشتری دارند.', 'برای مقایسه آگاهانه‌تر مسیرهای تحصیلی و برنامه‌ریزی برای تقویت مهارت‌های لازم.'],
      ['شناخت روش‌های ترجیحی یادگیری و عادت‌هایی که به مطالعه کمک می‌کنند.', 'روش‌هایی که احتمالاً یادگیری را برای شما آسان‌تر می‌کنند و عادت‌هایی که نیاز به تقویت دارند.', 'برای تنظیم برنامه مطالعه، انتخاب روش تمرین مناسب و پیشرفت هدفمندتر در درس‌ها.'],
      ['بررسی جنبه‌هایی از حافظه و توجه که در یادگیری و مطالعه نقش دارند.', 'نقاط قوت و دشواری‌های احتمالی در به‌خاطر سپردن، بازیابی اطلاعات و حفظ تمرکز.', 'برای انتخاب تمرین‌ها و راهبردهای مطالعه متناسب با نیازهای یادگیری شما.'],
      ['شناخت واکنش‌ها و نگرانی‌های مرتبط با امتحان و موقعیت‌های ارزیابی.', 'موقعیت‌های تنش‌زا و الگوهایی که ممکن است بر آمادگی یا عملکرد امتحانی اثر بگذارند.', 'برای برنامه‌ریزی آمادگی، تمرین راهکارهای آرام‌سازی و مدیریت بهتر جلسه امتحان.'],
      ['بررسی مهارت‌های استدلال، تحلیل اطلاعات و حل مسئله.', 'شیوه برخورد شما با مسئله‌ها و نوع توانایی‌هایی که در تکلیف‌های شناختی بهتر بروز می‌کنند.', 'برای انتخاب تمرین‌های فکری و راهبردهای یادگیری متناسب با نیازهای شما.'],
      ['شناخت علاقه‌های شغلی و زمینه‌هایی که برای آینده کاری جذاب‌ترند.', 'حوزه‌های کاری مورد علاقه و موضوعاتی که می‌توانند جهت انتخاب مسیر را روشن‌تر کنند.', 'برای ساختن گزینه‌های شغلی، تعیین مهارت‌های موردنیاز و ترسیم گام‌های بعدی.'],
      ['شناخت ترجیحات رفتاری و شیوه‌ای که معمولاً در محیط کار فعالیت می‌کنید.', 'سبک تعامل، سازمان‌دهی کار و شرایطی که به عملکرد حرفه‌ای بهتر شما کمک می‌کنند.', 'برای انتخاب نقش مناسب‌تر، بهبود همکاری و تنظیم هدف‌های رشد حرفه‌ای.'],
      ['بررسی نحوه برنامه‌ریزی، اولویت‌بندی و استفاده از زمان در کارهای روزانه.', 'الگوی استفاده از زمان، عوامل ایجاد تأخیر و فرصت‌های بهبود بهره‌وری.', 'برای تنظیم برنامه واقع‌بینانه، اولویت‌بندی کارها و پیگیری منظم هدف‌ها.'],
      ['شناخت نحوه تشخیص و مدیریت هیجان‌ها در موقعیت‌های کاری.', 'واکنش شما به فشار کاری، بازخورد و تعامل با همکاران یا مدیران.', 'برای تقویت ارتباط حرفه‌ای، مدیریت تعارض و همکاری مؤثرتر در مسیر اهداف شغلی.'],
      ['شناخت رویکرد شما در هدایت دیگران، تصمیم‌گیری و پذیرش مسئولیت.', 'ترجیحات رهبری، شیوه ارزیابی گزینه‌ها و زمینه‌های قابل تقویت در تصمیم‌ها.', 'برای تعیین هدف‌های توسعه مدیریتی و انتخاب تمرین‌هایی برای تصمیم‌گیری و هدایت بهتر.'],
      ['بررسی شیوه همکاری، مشارکت و مواجهه با اختلاف‌نظر در گروه.', 'نقش و رفتار شما در کار گروهی و روش‌هایی که برای حل اختلاف به کار می‌برید.', 'برای بهبود همکاری، حل سازنده تعارض و پیشبرد هدف‌های مشترک.'],
      ['شناخت نشانه‌های فشار و خستگی شغلی و راه‌های بازیابی انرژی.', 'عوامل فرساینده، منابع انرژی و الگوهای استراحت و بازیابی شما.', 'برای بازتنظیم بار کاری، توجه به نیازهای بازیابی و ایجاد تعادل پایدارتر در کار.'],
      ['ترسیم تصویری از توانمندی‌ها و ظرفیت‌های موجود در یک تیم.', 'ترکیب مهارت‌ها، نقاط قوت جمعی و حوزه‌هایی که ممکن است به پشتیبانی بیشتری نیاز داشته باشند.', 'برای تقسیم مسئولیت مناسب‌تر، برنامه توسعه تیم و هم‌راستایی توانمندی‌ها با اهداف سازمان.'],
      ['شناخت ترجیحات اعضای تیم در همکاری، ارتباط و هماهنگی.', 'الگوهای تعامل تیمی، نیازهای ارتباطی و زمینه‌های احتمالی اصطکاک در همکاری.', 'برای بهبود هماهنگی، تعریف شیوه‌های همکاری و پیشبرد هدف‌های مشترک تیم.'],
      ['بررسی رفتارها و مهارت‌های مرتبط با هدایت مؤثر تیم و سازمان.', 'نقاط قوت مدیریتی و زمینه‌هایی که می‌توانند با آموزش یا بازخورد تقویت شوند.', 'برای طراحی برنامه توسعه مدیران و هم‌راستاسازی شیوه رهبری با اهداف سازمان.'],
      ['شناخت تجربه کارکنان از فضای همکاری، ارزش‌ها و شیوه‌های جاری سازمان.', 'برداشت‌های مشترک و تفاوت‌های تجربه افراد از فرهنگ و محیط سازمان.', 'برای شناسایی اولویت‌های بهبود محیط کار و تقویت فرهنگی که از اهداف سازمان پشتیبانی کند.'],
      ['شناسایی نیازهای یادگیری و آموزش در افراد یا واحدهای سازمان.', 'مهارت‌هایی که نیازمند تقویت‌اند و موضوعاتی که آموزش در آن‌ها بیشترین فایده را دارد.', 'برای اولویت‌بندی آموزش‌ها، تخصیص بهتر منابع و پیوند دادن یادگیری به اهداف سازمان.'],
      ['مقایسه مهارت‌های موجود با مهارت‌های موردنیاز برای نقش‌ها و برنامه‌های سازمان.', 'فاصله‌های مهارتی، حوزه‌های قوت و نیازهای توسعه در تیم یا سازمان.', 'برای تعیین اولویت جذب و آموزش و ساخت برنامه‌ای برای نزدیک شدن به اهداف آینده.'],
    ],
    en: [
      ['Explore emotional awareness and ways of managing emotional responses.', 'Your reported patterns of awareness, empathy and reactions in different situations.', 'Support healthier communication, stress management and more considered choices.'],
      ['Identify work areas and activities that better match your interests.', 'The themes and environments you are more drawn to.', 'Narrow career options and plan relevant skill development.'],
      ['Explore relatively consistent preferences and behavioral patterns.', 'Personal preferences that may influence decisions and interactions.', 'Set realistic goals and choose growth approaches that fit your preferences.'],
      ['Explore reasoning, problem-solving and pattern recognition.', 'A snapshot of performance on cognitive tasks, not a definition of your worth or intelligence.', 'Choose learning and problem-solving strategies that suit your needs.'],
      ['Explore communication, interaction and social skills.', 'Patterns in empathy, expressing needs and interacting with others.', 'Strengthen relationships and collaboration toward shared goals.'],
      ['Explore attention, focus and managing distractions.', 'Conditions that support your focus and situations that may disrupt it.', 'Build more practical study and work routines.'],
      ['Explore wellbeing and ways of responding to everyday pressure.', 'Sources of stress and habits that may support your wellbeing.', 'Choose sustainable self-care habits and manageable improvement goals.'],
      ['Explore academic strengths and interests when considering study options.', 'Subjects and fields that may align with your reported interests and strengths.', 'Compare study pathways and plan relevant skill development.'],
      ['Explore learning preferences and study habits.', 'Approaches that may make learning easier and habits worth strengthening.', 'Shape a study plan and choose more suitable practice methods.'],
      ['Explore memory and attention skills involved in learning.', 'Possible strengths and challenges in remembering, recalling and focusing.', 'Choose study strategies that better match your learning needs.'],
      ['Explore concerns and responses related to exams and evaluation.', 'Situations that create pressure and patterns that may affect preparation.', 'Plan preparation and practice strategies for managing exam stress.'],
      ['Explore reasoning, information analysis and problem-solving.', 'How you approach problems and which cognitive skills stand out in tasks.', 'Choose thinking exercises and learning strategies suited to your needs.'],
      ['Explore career interests and appealing future work areas.', 'Work themes that may help clarify possible career directions.', 'Identify career options, required skills and next steps.'],
      ['Explore work preferences and your usual approach to professional tasks.', 'Interaction and work-organization patterns that may support your performance.', 'Choose suitable roles and set professional development goals.'],
      ['Explore planning, prioritizing and using time in daily work.', 'Time-use patterns, causes of delay and opportunities to improve productivity.', 'Create realistic schedules and follow priorities consistently.'],
      ['Explore recognizing and managing emotions at work.', 'Responses to work pressure, feedback and workplace interactions.', 'Strengthen professional communication and constructive collaboration.'],
      ['Explore approaches to leadership, decisions and responsibility.', 'Leadership preferences and areas for further decision-making development.', 'Set management development goals and practice effective leadership.'],
      ['Explore collaboration, participation and handling disagreement in teams.', 'Your teamwork patterns and approaches to resolving differences.', 'Improve cooperation and progress toward shared goals.'],
      ['Explore signs of work strain and ways of restoring energy.', 'Sources of fatigue and patterns of rest and recovery.', 'Rebalance workload and build sustainable work habits.'],
      ['Build an overview of capabilities and capacity across a team.', 'Collective strengths and areas that may need additional support.', 'Align responsibilities and team development with organizational goals.'],
      ['Explore how team members prefer to collaborate and coordinate.', 'Interaction patterns and possible friction points in teamwork.', 'Improve coordination and progress toward shared team goals.'],
      ['Explore skills and behaviors involved in effective leadership.', 'Leadership strengths and areas that may benefit from feedback or learning.', 'Plan leadership development aligned with organizational goals.'],
      ['Explore employee experience of collaboration, values and workplace practices.', 'Shared themes and differences in how people experience the organization.', 'Identify workplace improvements that support organizational goals.'],
      ['Identify learning and training needs across people or teams.', 'Skills and topics where learning may provide the greatest benefit.', 'Prioritize training and connect learning investments to organizational goals.'],
      ['Compare current skills with those required for roles and future plans.', 'Skill gaps, strengths and development needs across a team.', 'Prioritize hiring and training to support future organizational goals.'],
    ],
  } as const;
  const styleLabels = {
    fa: 'سبک و ویژگی‌های آزمون',
    en: 'Format and key features',
    ar: 'أسلوب الاختبار وميزاته',
    zh: '测评形式与特点',
  } as const;
  const testStyles = {
    fa: [
      'پرسش‌ها معمولاً موقعیت‌ها و واکنش‌های روزمره را بررسی می‌کنند. تمرکز بر آگاهی هیجانی، همدلی و شیوه تنظیم احساسات است؛ پاسخ درست و غلطی برای خودشناسی وجود ندارد.',
      'این ارزیابی بر پایه الگوی علایق هالند (RIASEC) در شش حوزه علاقه شغلی تنظیم می‌شود. پاسخ‌ها ترجیحات شما نسبت به فعالیت‌ها و محیط‌های کاری را مقایسه می‌کنند، نه میزان مهارت یا شایستگی قطعی را.',
      'پرسش‌ها ترجیحات و رفتارهای معمول را در موقعیت‌های گوناگون بررسی می‌کنند. نتیجه تصویری کلی از چند بُعد شخصیتی ارائه می‌دهد و برچسب قطعی یا تغییرناپذیر برای فرد نیست.',
      'این آزمون از تکلیف‌های شناختی مانند استدلال، تشخیص الگو و حل مسئله تشکیل می‌شود. تفسیر نتیجه به نوع ابزار، شرایط اجرا و هنجارهای معتبر وابسته است.',
      'پرسش‌ها موقعیت‌های ارتباطی و تعامل اجتماعی را مطرح می‌کنند. تمرکز بر همدلی، بیان نیازها، گوش‌دادن و شیوه همکاری است و پاسخ‌ها برای شناسایی زمینه‌های قابل تقویت به کار می‌روند.',
      'این ارزیابی با پرسش‌ها یا تمرین‌های کوتاه، توجه پایدار، تمرکز و مدیریت حواس‌پرتی را بررسی می‌کند. عملکرد می‌تواند تحت تأثیر خواب، خستگی و شرایط محیطی باشد.',
      'پرسش‌ها تجربه روزمره، احساس بهزیستی و شیوه مواجهه با فشار را مرور می‌کنند. هدف، شناسایی الگوها و منابع حمایت‌کننده است؛ این ابزار به‌تنهایی تشخیص پزشکی یا روان‌شناختی نمی‌دهد.',
      'این ارزیابی توانمندی‌ها و علاقه‌های مرتبط با درس و حوزه‌های تحصیلی را کنار هم بررسی می‌کند. نتیجه برای مقایسه گزینه‌هاست و جایگزین بررسی شرایط واقعی رشته‌ها نیست.',
      'پرسش‌ها ترجیح‌های یادگیری و عادت‌های مطالعه را مرور می‌کنند؛ مانند تمرین، مرور، یادداشت‌برداری و برنامه‌ریزی. نتیجه نسخه ثابت برای یادگیری نیست و می‌تواند به انتخاب روش‌های متنوع کمک کند.',
      'این آزمون بر یادآوری، نگهداری اطلاعات و تمرکز در فعالیت‌های یادگیری تمرکز دارد. نتیجه بهتر است در کنار عادت مطالعه و شرایط اجرای آزمون تفسیر شود.',
      'پرسش‌ها واکنش‌ها و نگرانی‌های مرتبط با امتحان و موقعیت ارزیابی را بررسی می‌کنند. تمرکز بر عوامل فشار، آمادگی و راهبردهای مقابله‌ای است و نتیجه تشخیص بالینی محسوب نمی‌شود.',
      'این ارزیابی با مسئله‌ها و پرسش‌های استدلالی، شیوه تحلیل اطلاعات و رسیدن به نتیجه را بررسی می‌کند. بر دقت، الگوی حل مسئله و نقاط قابل تمرین تمرکز دارد.',
      'این آزمون علاقه‌ها را در موضوعات و محیط‌های کاری مختلف بررسی می‌کند. خروجی، سرنخ‌هایی برای کاوش مسیرهای شغلی و مهارت‌های موردنیاز فراهم می‌کند، نه انتخاب قطعی یک شغل.',
      'پرسش‌ها ترجیحات شما در انجام وظایف، تعامل حرفه‌ای و سازمان‌دهی کار را مرور می‌کنند. نتیجه برای شناخت سبک کاری و شرایطی است که می‌تواند به عملکرد بهتر کمک کند.',
      'این ارزیابی الگوی برنامه‌ریزی، اولویت‌بندی، تعویق و استفاده از زمان را بررسی می‌کند. پرسش‌ها بر عادت‌های واقعی کار تمرکز دارند و می‌توانند مبنای اصلاح برنامه روزانه باشند.',
      'پرسش‌ها موقعیت‌های رایج محیط کار، مانند دریافت بازخورد، فشار و همکاری را مطرح می‌کنند. تمرکز بر شناخت و تنظیم هیجان‌ها در تعامل حرفه‌ای است.',
      'این آزمون رویکردهای تصمیم‌گیری، پذیرش مسئولیت و هدایت دیگران را بررسی می‌کند. نتیجه بازخوردی توسعه‌ای است و توان رهبری را به یک امتیاز واحد محدود نمی‌کند.',
      'پرسش‌ها موقعیت‌های همکاری تیمی، تقسیم مسئولیت و اختلاف‌نظر را بررسی می‌کنند. هدف شناخت شیوه مشارکت و راه‌های سازنده‌تر حل تعارض است.',
      'این ارزیابی نشانه‌های فشار کاری، خستگی و عادت‌های بازیابی انرژی را مرور می‌کند. نتیجه برای توجه به تعادل و نیازهای حمایتی است و تشخیص پزشکی محسوب نمی‌شود.',
      'این ارزیابی نمایی تجمیعی از توانمندی‌ها و ظرفیت‌های اعضای تیم ارائه می‌دهد. تفسیر باید در سطح تیم و با رعایت محرمانگی انجام شود، نه برای برچسب‌زنی یا قضاوت تک‌بعدی افراد.',
      'پرسش‌ها تجربه کارکنان از هماهنگی، تبادل اطلاعات و همکاری را بررسی می‌کنند. نتیجه می‌تواند تفاوت ترجیحات و نقاط اصطکاک در فرایندهای تیمی را آشکار کند.',
      'این ارزیابی رفتارها و مهارت‌های مرتبط با هدایت تیم، ارتباط و تصمیم‌گیری را از منظر توسعه‌ای مرور می‌کند. بهتر است نتیجه با بازخورد و شواهد کاری تکمیل شود.',
      'پرسش‌ها تجربه افراد از ارزش‌ها، شیوه همکاری و فضای کاری را می‌سنجند. نتیجه تصویری از الگوهای مشترک و تفاوت دیدگاه‌هاست و باید به‌صورت جمعی و محرمانه تفسیر شود.',
      'این فرایند نیازهای یادگیری را با توجه به نقش‌ها و مهارت‌های موردنیاز بررسی می‌کند. خروجی به اولویت‌بندی موضوعات آموزشی و طراحی برنامه توسعه کمک می‌کند.',
      'این ارزیابی مهارت‌های موجود را با نیازهای نقش‌ها و برنامه‌های آینده مقایسه می‌کند. نتیجه برای شناسایی حوزه‌های توسعه در سطح تیم یا سازمان است، نه قضاوت قطعی درباره افراد.'
    ],
    en: [
      'Uses everyday situations and responses to explore emotional awareness, empathy and regulation. There are no right or wrong answers in this self-reflection questionnaire.',
      'Organized around Holland’s six RIASEC interest areas. It compares preferences for activities and work environments, not proven skill or job competence.',
      'Reviews usual preferences and behaviors across different situations. It offers a broad view of personality dimensions, not a fixed or definitive label.',
      'Uses cognitive tasks such as reasoning, pattern recognition and problem-solving. Interpretation depends on the instrument, testing conditions and appropriate norms.',
      'Presents social and communication situations, focusing on empathy, expressing needs, listening and collaboration to identify areas for growth.',
      'Uses short questions or tasks to explore sustained attention, focus and distraction management. Results may vary with sleep, fatigue and environment.',
      'Reviews everyday wellbeing and responses to pressure. It helps identify patterns and supports; it is not, by itself, a medical or psychological diagnosis.',
      'Considers academic strengths and interests together. Results help compare options but do not replace researching real study pathways and requirements.',
      'Reviews learning preferences and study habits such as practice, revision, note-taking and planning. It does not assign one fixed learning style.',
      'Focuses on recall, retaining information and attention during learning. Interpret results alongside study habits and testing conditions.',
      'Explores concerns and responses around exams and evaluation. It focuses on pressure factors and coping strategies, not clinical diagnosis.',
      'Uses reasoning questions and problems to explore how information is analyzed and conclusions are reached, highlighting practice opportunities.',
      'Explores interests across work themes and environments. Results offer starting points for career exploration, not a definitive job assignment.',
      'Reviews preferences in completing tasks, professional interaction and organizing work, highlighting conditions that may support performance.',
      'Explores planning, prioritizing, procrastination and time use, providing a basis for improving everyday work routines.',
      'Uses common workplace situations such as feedback, pressure and collaboration to explore emotional awareness and regulation at work.',
      'Reviews approaches to decisions, responsibility and guiding others. Feedback is developmental and cannot be reduced to one leadership score.',
      'Explores teamwork, shared responsibilities and disagreement to identify collaboration patterns and constructive ways to resolve conflict.',
      'Reviews work strain, fatigue and recovery habits. It supports reflection on balance and support needs; it is not a medical diagnosis.',
      'Provides an aggregated view of team capabilities. Interpret at team level with confidentiality, not as a one-dimensional judgment of individuals.',
      'Explores coordination, information sharing and collaboration experiences to reveal preferences and possible friction in team processes.',
      'Reviews leadership-related behaviors in communication, direction and decision-making. Combine results with feedback and workplace evidence.',
      'Explores employee experience of values, collaboration and workplace climate. Interpret shared patterns confidentially at group level.',
      'Identifies learning needs in relation to roles and required skills, helping prioritize training and development plans.',
      'Compares current capabilities with role and future needs to identify team or organizational development areas, not to label individuals.'
    ]
  } as const;
  const localizedStyles = locale === 'fa' ? testStyles.fa : locale === 'en' ? testStyles.en : items.map((item, index) => locale === 'ar'
    ? `يراجع هذا التقييم ${item[1]} وتساعد إجاباته على فهم التفضيلات والقدرات ومجالات التطوير. تُفسَّر النتيجة في ضوء ظروف الإجابة ولا تمثل حكماً نهائياً على الشخص.`
    : `本测评通过相关问题了解个人特点与偏好，帮助识别优势和发展方向。结果应结合答题情况理解，不构成对个人的绝对判断。`);

  const labels = detailLabels[locale as keyof typeof detailLabels] ?? detailLabels.en;
  const details = locale === 'fa'
    ? detailCopy.fa
    : locale === 'en'
      ? detailCopy.en
      : items.map((item) => locale === 'ar'
        ? [item[1], 'تساعد إجاباتك على تكوين فهم أوضح لأسلوبك واحتياجاتك ونقاط القوة والجوانب التي يمكن تطويرها.', 'تمنحك النتائج مؤشرات عملية لاختيار خطوات مناسبة وتحسين تقدمك نحو أهدافك.']
        : [item[1], '你的回答有助于进一步了解你的特点、需求、优势以及可以提升的方面。', '结果可以提供实用参考，帮助你选择合适的行动，并逐步实现目标。']);
  const [isTestDialogClosing, setIsTestDialogClosing] = useState(false);
  const closeTestDialog = () => {
    if (isTestDialogClosing) return;
    setIsTestDialogClosing(true);
    window.setTimeout(() => { setSelectedTest(null); setIsTestDialogClosing(false); }, 480);
  };
  const iconPaths: Record<string, string[]> = {
    heart: ['M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z'],
    info: ['M12 16v-4', 'M12 8h.01', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'],
    compass: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'm16.2 7.8-2.8 5.4-5.6 3 2.8-5.6 5.6-2.8Z'],
    user: ['M20 21a8 8 0 0 0-16 0', 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
    brain: ['M12 18V5', 'M9 5a3 3 0 0 0-6 1 4 4 0 0 0 0 7 3 3 0 0 0 3 5h3', 'M15 5a3 3 0 0 1 6 1 4 4 0 0 1 0 7 3 3 0 0 1-3 5h-3'],
    users: ['M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M20 8a3 3 0 0 1 0 6', 'M22 21v-2a4 4 0 0 0-3-3.9'],
    focus: ['M3 8V5a2 2 0 0 1 2-2h3', 'M16 3h3a2 2 0 0 1 2 2v3', 'M21 16v3a2 2 0 0 1-2 2h-3', 'M8 21H5a2 2 0 0 1-2-2v-3', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
    leaf: ['M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-6 8-16Z', 'M4 20c3-5 7-8 13-11'],
    graduation: ['m2 10 10-5 10 5-10 5-10-5Z', 'M6 12v5c4 3 8 3 12 0v-5', 'M22 10v6'],
    book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z'],
    puzzle: ['M20 13h-3a2 2 0 1 0-4 0v3h-3a2 2 0 1 1-4 0v-3H3V4h7V3a2 2 0 1 1 4 0v1h6v9Z'],
    clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 6v6l4 2'],
    flag: ['M5 21V4', 'M5 4c5-3 9 3 14 0v11c-5 3-9-3-14 0'],
    handshake: ['m8 12 3 3a2 2 0 0 0 3-3l-2-2', 'm14 10 2-2 5 5-4 4-3-3', 'M3 13l4 4 4-4-5-5-4 5Z'],
    building: ['M3 21h18', 'M5 21V5l7-3 7 3v16', 'M9 9h1m4 0h1m-6 4h1m4 0h1m-4 8v-4h2v4'],
    chart: ['M3 3v18h18', 'M8 16v-5', 'M13 16V7', 'M18 16v-8'],
    clipboardAlert: ['M9 4h6', 'M9 2h6a2 2 0 0 1 2 2v2h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2V4a2 2 0 0 1 2-2Z', 'M12 10v4', 'M12 17h.01'],
    leadership: ['M12 3 14.5 8.5 20.5 9.2 16 13.4 17.2 19.5 12 16.5 6.8 19.5 8 13.4 3.5 9.2 9.5 8.5 12 3Z', 'M5 21h14'],
    batteryLow: ['M7 7h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z', 'M22 10v4', 'M8 10v4'],
    jobBriefcase: [
    'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
    'M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z'
  ],
    brainProfile: [
    'M12 18V5',
    'M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4',
    'M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294',
    'M17.996 5.125a4 4 0 0 1 2.526 5.77',
    'M18 18a4 4 0 0 0 2-7.465',
    'M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517',
    'M6 18a4 4 0 0 1-2-7.465',
    'M6.004 5.125a4 4 0 0 0-2.526 5.77'
  ],
    userSearch: [
    'M15 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    'M2 21a8 8 0 0 1 10.434-7.62',
    'M21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    'm22 22-1.9-1.9'
  ],
    peopleNetwork: [
    'M14 21a6 6 0 0 0-12 0',
    'M22 17a6 6 0 0 0-6-6 4 4 0 1 0-3.2-6.4',
    'M12 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z'
  ]
  };

  const renderIcon = (name: string, className = 'h-6 w-6') => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(iconPaths[name] ?? iconPaths.brain).map((d, index) => <path key={index} d={d} />)}
    </svg>
  );

  return (
    <section dir={direction} className="mb-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map(([name, description, icon, active], testIndex) => (
          <article key={name} className="group relative flex min-h-48 flex-col items-center overflow-hidden rounded-2xl border border-[#e1dbea] bg-[#faf9fc] p-4 text-center transition-colors hover:border-[#b9a6d5] hover:bg-[#f3eff8]">
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-10 z-0 text-[#39296a]/[0.08]" style={{ left: "-2rem" }}>
              {renderIcon(icon, 'h-40 w-40')}
            </span>
            <div className="relative z-10 flex w-full flex-col items-center justify-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#39296a] to-[#83205e] text-white shadow-sm">{renderIcon(icon)}</span>
              <span className={'rounded-full px-2.5 py-1 text-[10px] font-semibold ' + (active ? 'bg-emerald-50 text-emerald-700' : 'bg-[#efedf2] text-[#858091]')}>{active ? words.available : words.planned}</span>
            </div>
            <h2 className="relative z-10 mt-3 text-sm font-semibold text-[#2b2440]">{name}</h2>
            <div className="relative z-10 mt-1 flex w-full justify-center">
              <button type="button" onClick={() => { const detail = details[audience === 'general' ? testIndex : audience === 'students' ? testIndex + 7 : audience === 'employees' ? testIndex + 13 : testIndex + 19]; setSelectedTest({ name, description, active, purpose: detail[0], insight: detail[1], goalImpact: detail[2], style: localizedStyles[audience === 'general' ? testIndex : audience === 'students' ? testIndex + 7 : audience === 'employees' ? testIndex + 13 : testIndex + 19] }); }} className="inline-flex items-center justify-center gap-1 text-center text-xs font-semibold text-[#51416f] transition hover:text-[#0862d9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0862d9]"><span className="tk-assessment-about-icon">{renderIcon('info', 'h-4 w-4')}</span><span>{words.about}</span></button>
            </div>
            <div dir="ltr" className="relative z-10 mt-4 flex w-full flex-wrap items-center justify-center gap-2 border-t border-[#e1dbea] pt-3">
              
              {active ? (
                <>
                <Link href="/assessment" className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#39296a] bg-white px-4 py-2 text-xs font-semibold text-[#39296a] transition-colors hover:border-[#83205e] hover:bg-[#39296a] hover:text-white"><span>{words.start}</span><span aria-hidden="true">{direction === 'rtl' ? '←' : '→'}</span></Link>
                <button type="button" dir={direction} title={words.share} className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#39296a] bg-white px-4 py-2 text-xs font-semibold text-[#39296a] shadow-sm transition-colors hover:bg-[#39296a] hover:border-[#83205e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e]"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4" /></svg><span>{words.share}</span></button>
                </>
              ) : (
                <>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title={words.disabled}
                  style={{ background: 'linear-gradient(#faf9fc, #faf9fc) padding-box, linear-gradient(to right, #39296a, #83205e) border-box' }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-transparent px-4 py-2 text-xs font-semibold opacity-55">
                  <span className="bg-gradient-to-r from-[#39296a] to-[#83205e] bg-clip-text text-transparent">{words.start}</span>
                  <span aria-hidden="true" className="bg-gradient-to-r from-[#39296a] to-[#83205e] bg-clip-text text-transparent">{direction === 'rtl' ? '←' : '→'}</span>
                </button>
                <button type="button" dir={direction} title={words.share} className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#39296a] bg-white px-4 py-2 text-xs font-semibold text-[#39296a] shadow-sm transition-colors hover:bg-[#39296a] hover:border-[#83205e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e]"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4" /></svg><span>{words.share}</span></button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
      {selectedTest && (
        <div className={"fixed inset-0 z-[160] flex items-center justify-center bg-[#100b20]/75 p-4 backdrop-blur-sm " + (isTestDialogClosing ? "tk-modal-is-closing" : "tk-modal-is-opening")} onMouseDown={(event) => { if (event.target === event.currentTarget) closeTestDialog(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="assessment-test-details-title" className="w-full max-w-lg rounded-2xl border border-[#d8cde8] bg-white p-6 text-[#2b2440] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                
                <h2 id="assessment-test-details-title" className="mt-1 flex items-center gap-2 text-lg font-bold"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#39296a] to-[#83205e] text-white">{renderIcon(items.find((item) => item[0] === selectedTest.name)?.[2] ?? "info", "h-5 w-5")}</span><span>{selectedTest.name}</span></h2>
                <p className="mt-1 ms-11 text-xs font-semibold text-[#766b8b]">{words.about}</p>
              </div>
              <button type="button" aria-label={words.close} title={words.close} onClick={closeTestDialog} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3eff8] text-[#51416f] transition hover:bg-[#e9e3f2]"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
            </div>
            <div className="mt-5 grid gap-3">
              {[
                { title: labels[0], body: selectedTest.purpose },
                { title: labels[1], body: selectedTest.insight },
                { title: labels[2], body: selectedTest.goalImpact },
                { title: styleLabels[locale as keyof typeof styleLabels] ?? styleLabels.en, body: selectedTest.style },
              ].map((section, index) => (
                <article key={section.title} className="rounded-xl border border-[#e1dbea] bg-[#f7f5fa] p-4 text-start">
                  <h3 className="text-sm font-bold text-[#39296a]">{section.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-[#655d76]">{section.body}</p>
                </article>
              ))}
            </div>
            <p className="mt-4 text-xs leading-6 text-[#777083]">{selectedTest.description}</p>
            <div className="mt-3 rounded-xl border border-[#e1dbea] bg-white p-3 text-xs leading-6 text-[#655d76]">
              {selectedTest.active ? words.active : words.disabled}
            </div>
            <div dir="ltr" className="mt-6 flex flex-wrap justify-start gap-2">
                            {selectedTest.active && <Link href="/assessment" onClick={closeTestDialog} className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#39296a] bg-white px-4 py-2 text-xs font-semibold text-[#39296a] transition-colors hover:border-[#83205e] hover:bg-[#39296a] hover:text-white"><span>{words.start}</span><span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center">{renderIcon(items.find((item) => item[0] === selectedTest.name)?.[2] ?? "info", "h-4 w-4")}</span></Link>}
              <button type="button" title={words.share} className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#39296a] bg-white px-4 py-2 text-xs font-semibold text-[#39296a] shadow-sm transition-colors hover:bg-[#39296a] hover:border-[#83205e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e]"><span>{words.share}</span><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4" /></svg></button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, direction, t } = useLocale();
  const [activeTab, setActiveTab] = useState<RibbonTab>('profile');
  const [selectedAssessmentAudience, setSelectedAssessmentAudience] = useState<'general' | 'students' | 'employees' | 'organizations' | null>(null);
  const [isSubmenuPinned, setIsSubmenuPinned] = useState(false);
  const [isRibbonHovered, setIsRibbonHovered] = useState(false);
  const [openRibbonMenu, setOpenRibbonMenu] = useState<string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isLogoutDialogClosing, setIsLogoutDialogClosing] = useState(false);
  const closeLogoutDialog = () => {
    if (isLogoutDialogClosing) return;
    setIsLogoutDialogClosing(true);
    window.setTimeout(() => { setIsLogoutConfirmOpen(false); setIsLogoutDialogClosing(false); }, 480);
  };
  const [authStatus, setAuthStatus] = useState<'checking' | 'authorized' | 'error'>('checking');
  const shellRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const submenuRef = useRef<HTMLDivElement | null>(null);


  useEffect(() => {
    if (authStatus !== 'authorized') return;

    const shell = shellRef.current;
    const header = headerRef.current;
    const submenu = submenuRef.current;

    if (!shell || !header || !submenu) return;

    const topBar = header.querySelector<HTMLElement>(':scope > div');
    const tabBar = header.querySelector<HTMLElement>('.tk-ribbon-workspace > nav');

    if (!topBar || !tabBar) return;

    const updateRibbonOffsets = () => {
      const topBarHeight = Math.ceil(topBar.getBoundingClientRect().height);
      const tabBarHeight = Math.ceil(tabBar.getBoundingClientRect().height);
      const headerHeight = topBarHeight + tabBarHeight;
      const submenuHeight = Math.ceil(submenu.getBoundingClientRect().height);

      shell.style.setProperty('--tk-dashboard-header-height', `${headerHeight}px`);
      shell.style.setProperty('--tk-dashboard-submenu-height', `${submenuHeight}px`);
    };

    updateRibbonOffsets();

    const observer = new ResizeObserver(updateRibbonOffsets);
    observer.observe(topBar);
    observer.observe(tabBar);
    observer.observe(submenu);
    window.addEventListener('resize', updateRibbonOffsets);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateRibbonOffsets);
    };
  }, [authStatus]);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      if (!isAuthenticated()) {
        logout();
        router.replace('/login');
        return;
      }

      try {
        const session = await apiFetch<{ user: { id: string; phone: string; role: string } }>('/auth/me');

        if (active) {
          setAuthStatus('authorized');
        }
      } catch (error) {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          logout();
          router.replace('/login');
          return;
        }

        setAuthStatus('error');
      }
    }

    void verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/profile') ||
      pathname.startsWith('/report')
    ) {
      sessionStorage.setItem('tookepa_last_dashboard_path', pathname);
    }

    if (pathname === '/profile' || pathname.startsWith('/profile/')) {
      setActiveTab('profile');
    } else if (pathname.startsWith('/report')) {
      setActiveTab('reports');
    }
  }, [pathname]);

  const DEVELOPER_TEXT: Record<string, Record<string, string>> = {
    fa: {
      'توسعه‌دهنده': 'توسعه‌دهنده',
      'تنظیمات عمومی سایت': 'تنظیمات عمومی سایت',
      'هوش مصنوعی و ارائه‌دهندگان': 'هوش مصنوعی و ارائه‌دهندگان',
      'امنیت و دسترسی': 'امنیت و دسترسی',
      'عملیات و نگهداری': 'عملیات و نگهداری',
    },
    en: {
      'توسعه‌دهنده': 'Developer',
      'تنظیمات عمومی سایت': 'General Site Settings',
      'هوش مصنوعی و ارائه‌دهندگان': 'AI & Providers',
      'امنیت و دسترسی': 'Security & Access',
      'عملیات و نگهداری': 'Operations & Maintenance',
    },
      
    ar: {
      'توسعه‌دهنده': 'المطور',
      'تنظیمات عمومی سایت': 'إعدادات الموقع العامة',
      'هوش مصنوعی و ارائه‌دهندگان': 'الذكاء الاصطناعي ومزودو الخدمة',
      'امنیت و دسترسی': 'الأمان والصلاحيات',
      'عملیات و نگهداری': 'التشغيل والصيانة',
    },
      
    zh: {
      'توسعه‌دهنده': '开发者',
      'تنظیمات عمومی سایت': '网站常规设置',
      'هوش مصنوعی و ارائه‌دهندگان': '人工智能与服务提供商',
      'امنیت و دسترسی': '安全与权限',
      'عملیات و نگهداری': '运维管理',
    },
  };

  const ASSESSMENT_TEXT: Record<string, Record<string, string>> = {
    en: {
      'اسکن جامع': 'Comprehensive Scan', 'تست‌های عمومی': 'General Assessments',
      'دانش‌آموزان و دانشجویان': 'School & University Students', 'کارمندان و مدیران': 'Employees & Managers',
      'کسب‌وکارها و سازمان‌ها': 'Businesses & Organizations', 'سایر آزمون‌ها': 'Other Assessments',
      'گزارش و نمودار اسکن': 'Scan Report & Charts', 'سوابق ارزیابی': 'Assessment History',
      'راهنمای گزارش اسکن': 'Scan Report Guide',
      'آزمون علایق شغلی توکپا RIASEC': 'Tookepa RIASEC Career Interest Test',
      'شخصیت و خودشناسی': 'Personality & Self-Discovery', 'هوش هیجانی EQ': 'Emotional Intelligence (EQ)',
      'ارتباطات و مهارت‌های اجتماعی': 'Communication & Social Skills', 'تمرکز و توجه': 'Focus & Attention',
      'بهزیستی و مدیریت استرس': 'Wellbeing & Stress Management', 'استعداد تحصیلی و انتخاب رشته': 'Academic Aptitude & Study-Track Choice',
      'سبک یادگیری و مهارت مطالعه': 'Learning Style & Study Skills', 'حافظه و تمرکز تحصیلی': 'Academic Memory & Focus',
      'مدیریت امتحان و اضطراب تحصیلی': 'Exam Management & Academic Anxiety', 'استعداد و مسیر شغلی': 'Aptitude & Career Path',
      'توانایی شناختی و استدلال': 'Cognitive Ability & Reasoning', 'سبک کاری و شخصیت حرفه‌ای': 'Work Style & Professional Profile',
      'مدیریت زمان و بهره‌وری': 'Time Management & Productivity', 'هوش هیجانی در محیط کار': 'Workplace Emotional Intelligence',
      'رهبری و تصمیم‌گیری': 'Leadership & Decision-Making', 'کار تیمی و حل تعارض': 'Teamwork & Conflict Resolution',
      'فرسودگی شغلی و بازیابی': 'Occupational Burnout & Recovery', 'ظرفیت و ترکیب توانمندی تیم': 'Team Capacity & Capability Mix',
      'سبک همکاری کارکنان': 'Employee Collaboration Styles', 'رهبری و اثربخشی مدیران': 'Leadership & Manager Effectiveness',
      'فرهنگ و سلامت سازمانی': 'Organizational Culture & Health', 'نیازسنجی آموزشی': 'Training Needs Analysis',
      'شکاف مهارتی سازمان': 'Organizational Skills Gap', 'هوش و توانایی شناختی': 'Intelligence & Cognitive Ability',
      'هیجان و سلامت روان': 'Emotional Wellbeing & Mental Health', 'غربالگری سلامت روان': 'Mental Health Screening',
      'حافظه و یادگیری': 'Memory & Learning', 'توجه و عملکرد اجرایی': 'Attention & Executive Function',
      'اضطراب و ترس‌ها': 'Anxiety & Fears', 'خواب، انرژی و بازیابی': 'Sleep, Energy & Recovery',
      'استرس و فرسودگی': 'Stress & Burnout', 'روابط و تعامل نزدیک': 'Relationships & Close Interaction',
      'مهارت‌های حرفه‌ای': 'Professional Skills', 'خلاقیت و تفکر': 'Creativity & Thinking',
      'انگیزه و بهره‌وری': 'Motivation & Productivity', 'تفاوت‌های عصب‌شناختی': 'Neurodiversity',
      'غربالگری‌های تخصصی': 'Specialized Screening', 'سبک زندگی و بهزیستی': 'Lifestyle & Wellbeing',
      'ارزش‌ها و علایق شخصی': 'Personal Values & Interests', 'ابزارهای رسمی O*NET': 'Official O*NET Tools',
      'رشد فردی و تاب‌آوری': 'Personal Growth & Resilience',
      'تحلیل نتایج معتبر قبلی، روندها و پیشنهادهای مبتنی بر شواهد': 'Analyze validated previous results, trends and evidence-based next steps',
      'مشاهده گزارش جامع و روند نتایج': 'View the comprehensive report and result trends',
      'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها': 'Review completed assessments and their status',
      'تنها آزمون فعال این نسخه؛ شناخت علایق در شش بُعد هالند': 'The only active assessment in this release; explore interests across Holland’s six dimensions',
      'ابزارهای شخصیت تا تکمیل اعتبارسنجی و مجوز غیرفعال‌اند': 'Personality instruments remain disabled pending validation and licensing',
      'در انتظار انتخاب ابزار معتبر، ترجمه و مدل نمره‌گذاری': 'Pending selection of a validated instrument, translation and scoring model',
      'در انتظار ابزار معتبر و هنجارهای متناسب با گروه هدف': 'Pending a validated instrument and norms for the target population',
      'در انتظار ابزار معتبر و تعیین دامنه سنی': 'Pending a validated instrument and defined age range',
      'غربالگری‌ها تا تأیید مجوز و پروتکل ایمنی غیرفعال‌اند': 'Screeners remain disabled until licensing and safety protocols are approved',
      'ابزار راهنمای تحصیلی؛ طراحی و هنجاریابی هنوز کامل نیست': 'Academic guidance instrument; design and norming are not complete',
      'در انتظار تعریف ابزار معتبر و گزارش توسعه‌ای': 'Pending a validated instrument and developmental report',
      'نیازمند تکلیف معتبر و هنجارهای سنی': 'Requires validated tasks and age norms',
      'نیازمند ابزار معتبر و مسیر پشتیبانی مناسب سن': 'Requires a validated instrument and age-appropriate support pathway',
      'RIASEC فعال در بخش تست‌های عمومی؛ سایر ابزارها غیرفعال‌اند': 'RIASEC is active under General Assessments; other instruments remain disabled',
      'تا انتخاب آزمون معتبر و هنجار مناسب غیرفعال است': 'Disabled until a validated test and appropriate norms are selected',
      'بازخورد توسعه‌ای؛ نیازمند ابزار معتبر و مجاز': 'Developmental feedback; a validated and licensed instrument is required',
      'در انتظار طراحی و اعتبارسنجی ابزار': 'Instrument design and validation pending',
      'در انتظار نسخه معتبر و هنجارهای شغلی': 'Pending a validated form and occupational norms',
      'برای توسعه فردی؛ نه معیار قطعی استخدام یا ارتقا': 'For professional development, not a definitive hiring or promotion criterion',
      'در انتظار ابزار معتبر و شیوه تفسیر مسئولانه': 'Pending a validated instrument and responsible interpretation method',
      'غربالگری تا تأیید مجوز و مسیر ارجاع غیرفعال است': 'Screening remains disabled until licensing and referral pathways are approved',
      'نیازمند مدل ارزیابی تیمی و گزارش تجمیعی': 'Requires a team assessment model and aggregated reporting',
      'نیازمند ابزار معتبر و کنترل دسترسی مبتنی بر رضایت': 'Requires a validated instrument and consent-based access controls',
      'بازخورد توسعه‌ای؛ نه تصمیم خودکار استخدامی': 'Developmental feedback; not an automated hiring decision',
      'نیازمند روش‌شناسی معتبر و گزارش ناشناس/تجمیعی': 'Requires validated methodology and anonymous/aggregated reporting',
      'نیازمند چارچوب شایستگی و اعتبارسنجی': 'Requires a competency framework and validation',
      'نیازمند مدل مهارت، شواهد عملکرد و گزارش تجمیعی': 'Requires a skills model, performance evidence and aggregated reporting',
      'خانواده آزمون در انتظار ابزار، نمره‌گذاری و هنجار معتبر': 'Assessment family pending an instrument, scoring and validated norms',
      'ابزارهای این خانواده هنوز برای اجرا تأیید نشده‌اند': 'Instruments in this family are not yet approved for use',
      'غربالگری تشخیص نیست؛ نیازمند بازبینی بالینی و ایمنی': 'Screening is not diagnosis; clinical and safety review is required',
      'در انتظار طراحی و هنجاریابی': 'Design and norming pending',
      'در انتظار ابزار معتبر و تطبیق سنی': 'Pending a validated instrument and age adaptation',
      'غربالگری تا تکمیل مجوز و مسیر ارجاع غیرفعال است': 'Screening disabled until licensing and referral pathways are complete',
      'در انتظار ابزار معتبر و بررسی مجوز': 'Pending a validated instrument and licensing review',
      'در انتظار انتخاب نسخه و تأیید حقوق استفاده': 'Pending form selection and usage-rights approval',
      'در انتظار ابزار و تفسیر علمی': 'Pending an instrument and scientific interpretation',
      'در انتظار ابزار معتبر و چارچوب شایستگی': 'Pending a validated instrument and competency framework',
      'در انتظار تکلیف و معیار نمره‌گذاری معتبر': 'Pending validated tasks and scoring criteria',
      'در انتظار طراحی و اعتبارسنجی': 'Design and validation pending',
      'غربالگری تخصصی؛ نیازمند نسخه مجاز و مسیر ارجاع': 'Specialized screening; licensed form and referral pathway required',
      'انتشار منوط به پروتکل ایمنی و متخصص مسئول': 'Release requires a safety protocol and responsible specialist',
      'در انتظار تعریف شاخص و ابزار معتبر': 'Pending defined indicators and a validated instrument',
      'در انتظار ابزار معتبر و شیوه گزارش': 'Pending a validated instrument and reporting method',
      'اتصال رسمی و بررسی مجوز هنوز تکمیل نشده است': 'Official integration and licensing review are not complete',
      'در انتظار انتخاب نسخه و اعتبارسنجی': 'Pending form selection and validation',
    },
    ar: {
      'اسکن جامع': 'الفحص الشامل', 'تست‌های عمومی': 'التقييمات العامة',
      'دانش‌آموزان و دانشجویان': 'طلاب المدارس والجامعات', 'کارمندان و مدیران': 'الموظفون والمديرون',
      'کسب‌وکارها و سازمان‌ها': 'الشركات والمؤسسات', 'سایر آزمون‌ها': 'تقييمات أخرى',
      'گزارش و نمودار اسکن': 'تقرير الفحص والرسوم البيانية', 'سوابق ارزیابی': 'سجل التقييمات',
      'راهنمای گزارش اسکن': 'دليل تقرير الفحص',
      'آزمون علایق شغلی توکپا RIASEC': 'اختبار توكبا للاهتمامات المهنية RIASEC',
      'شخصیت و خودشناسی': 'الشخصية واكتشاف الذات', 'هوش هیجانی EQ': 'الذكاء العاطفي EQ',
      'ارتباطات و مهارت‌های اجتماعی': 'التواصل والمهارات الاجتماعية', 'تمرکز و توجه': 'التركيز والانتباه',
      'بهزیستی و مدیریت استرس': 'الرفاه وإدارة التوتر', 'استعداد تحصیلی و انتخاب رشته': 'الاستعداد الأكاديمي واختيار التخصص',
      'سبک یادگیری و مهارت مطالعه': 'أسلوب التعلم ومهارات الدراسة', 'حافظه و تمرکز تحصیلی': 'الذاكرة والتركيز الدراسي',
      'مدیریت امتحان و اضطراب تحصیلی': 'إدارة الامتحانات وقلق الدراسة', 'استعداد و مسیر شغلی': 'الاستعداد والمسار المهني',
      'توانایی شناختی و استدلال': 'القدرات المعرفية والاستدلال', 'سبک کاری و شخصیت حرفه‌ای': 'أسلوب العمل والشخصية المهنية',
      'مدیریت زمان و بهره‌وری': 'إدارة الوقت والإنتاجية', 'هوش هیجانی در محیط کار': 'الذكاء العاطفي في العمل',
      'رهبری و تصمیم‌گیری': 'القيادة واتخاذ القرار', 'کار تیمی و حل تعارض': 'العمل الجماعي وحل النزاعات',
      'فرسودگی شغلی و بازیابی': 'الإنهاك المهني والتعافي', 'ظرفیت و ترکیب توانمندی تیم': 'قدرات الفريق ومزيج المهارات',
      'سبک همکاری کارکنان': 'أنماط تعاون الموظفين', 'رهبری و اثربخشی مدیران': 'القيادة وفعالية المديرين',
      'فرهنگ و سلامت سازمانی': 'الثقافة والصحة التنظيمية', 'نیازسنجی آموزشی': 'تحليل الاحتياجات التدريبية',
      'شکاف مهارتی سازمان': 'فجوة المهارات المؤسسية', 'هوش و توانایی شناختی': 'الذكاء والقدرات المعرفية',
      'هیجان و سلامت روان': 'الرفاه العاطفي والصحة النفسية', 'غربالگری سلامت روان': 'فحص الصحة النفسية',
      'حافظه و یادگیری': 'الذاكرة والتعلم', 'توجه و عملکرد اجرایی': 'الانتباه والوظائف التنفيذية',
      'اضطراب و ترس‌ها': 'القلق والمخاوف', 'خواب، انرژی و بازیابی': 'النوم والطاقة والتعافي',
      'استرس و فرسودگی': 'التوتر والإنهاك', 'روابط و تعامل نزدیک': 'العلاقات والتفاعل الوثيق',
      'مهارت‌های حرفه‌ای': 'المهارات المهنية', 'خلاقیت و تفکر': 'الإبداع والتفكير',
      'انگیزه و بهره‌وری': 'الدافعية والإنتاجية', 'تفاوت‌های عصب‌شناختی': 'التنوع العصبي',
      'غربالگری‌های تخصصی': 'الفحوصات المتخصصة', 'سبک زندگی و بهزیستی': 'نمط الحياة والرفاه',
      'ارزش‌ها و علایق شخصی': 'القيم والاهتمامات الشخصية', 'ابزارهای رسمی O*NET': 'أدوات O*NET الرسمية',
      'رشد فردی و تاب‌آوری': 'النمو الشخصي والمرونة النفسية',
    },
    zh: {
      'اسکن جامع': '综合扫描', 'تست‌های عمومی': '通用测评',
      'دانش‌آموزان و دانشجویان': '中小学生与大学生', 'کارمندان و مدیران': '员工与管理者',
      'کسب‌وکارها و سازمان‌ها': '企业与组织', 'سایر آزمون‌ها': '其他测评',
      'گزارش و نمودار اسکن': '扫描报告与图表', 'سوابق ارزیابی': '测评记录',
      'راهنمای گزارش اسکن': '扫描报告指南',
      'آزمون علایق شغلی توکپا RIASEC': 'Tookepa RIASEC 职业兴趣测评',
      'شخصیت و خودشناسی': '人格与自我认知', 'هوش هیجانی EQ': '情绪智力 EQ',
      'ارتباطات و مهارت‌های اجتماعی': '沟通与社交技能', 'تمرکز و توجه': '专注与注意力',
      'بهزیستی و مدیریت استرس': '身心健康与压力管理', 'استعداد تحصیلی و انتخاب رشته': '学业能力与专业选择',
      'سبک یادگیری و مهارت مطالعه': '学习风格与学习技能', 'حافظه و تمرکز تحصیلی': '学习记忆与专注力',
      'مدیریت امتحان و اضطراب تحصیلی': '考试管理与学业焦虑', 'استعداد و مسیر شغلی': '职业兴趣与发展路径',
      'توانایی شناختی و استدلال': '认知能力与推理', 'سبک کاری و شخصیت حرفه‌ای': '工作风格与职业特征',
      'مدیریت زمان و بهره‌وری': '时间管理与效率', 'هوش هیجانی در محیط کار': '职场情绪智力',
      'رهبری و تصمیم‌گیری': '领导力与决策', 'کار تیمی و حل تعارض': '团队合作与冲突解决',
      'فرسودگی شغلی و بازیابی': '职业倦怠与恢复', 'ظرفیت و ترکیب توانمندی تیم': '团队能力与技能组合',
      'سبک همکاری کارکنان': '员工协作风格', 'رهبری و اثربخشی مدیران': '领导力与管理效能',
      'فرهنگ و سلامت سازمانی': '组织文化与健康', 'نیازسنجی آموزشی': '培训需求分析',
      'شکاف مهارتی سازمان': '组织技能差距', 'هوش و توانایی شناختی': '智力与认知能力',
      'هیجان و سلامت روان': '情绪健康与心理健康', 'غربالگری سلامت روان': '心理健康筛查',
      'حافظه و یادگیری': '记忆与学习', 'توجه و عملکرد اجرایی': '注意力与执行功能',
      'اضطراب و ترس‌ها': '焦虑与恐惧', 'خواب، انرژی و بازیابی': '睡眠、精力与恢复',
      'استرس و فرسودگی': '压力与倦怠', 'روابط و تعامل نزدیک': '关系与亲密互动',
      'مهارت‌های حرفه‌ای': '职业技能', 'خلاقیت و تفکر': '创造力与思维',
      'انگیزه و بهره‌وری': '动机与效率', 'تفاوت‌های عصب‌شناختی': '神经多样性',
      'غربالگری‌های تخصصی': '专项筛查', 'سبک زندگی و بهزیستی': '生活方式与身心健康',
      'ارزش‌ها و علایق شخصی': '个人价值观与兴趣', 'ابزارهای رسمی O*NET': 'O*NET 官方工具',
      'رشد فردی و تاب‌آوری': '个人成长与心理韧性',
    },
  };

  const DEVELOPER_DETAIL_TEXT: Record<string, Record<string, string>> = {
    en: {
      'هویت و اطلاعات سایت': 'Site Identity & Information',
      'زبان و منطقه': 'Language & Region',
      'برند و لوگو': 'Brand & Logo',
      'تنظیمات تاریخ': 'Date Settings',
      'ارائه‌دهنده و مدل': 'Provider & Model',
      'سقف مصرف API': 'API Usage Limits',
      'مسیریابی مدل‌ها': 'Model Routing',
      'Failover': 'Failover',
      'سیاست نشست و ورود': 'Session & Sign-in Policy',
      'نقش‌ها و دسترسی‌ها': 'Roles & Permissions',
      'حریم خصوصی': 'Privacy',
      'کلیدهای سرویس': 'Service Keys',
      'سلامت سرویس‌ها': 'Service Health',
      'حالت تعمیر': 'Maintenance Mode',
      'قابلیت‌های فعال': 'Feature Flags',
      'گزارش رویدادها': 'Event Logs',
      'پشتیبان‌گیری': 'Backups',
    },
    ar: {
      'هویت و اطلاعات سایت': 'هوية الموقع ومعلوماته',
      'زبان و منطقه': 'اللغة والمنطقة',
      'برند و لوگو': 'العلامة التجارية والشعار',
      'تنظیمات تاریخ': 'إعدادات التاريخ',
      'ارائه‌دهنده و مدل': 'مزود الخدمة والنموذج',
      'سقف مصرف API': 'حدود استهلاك API',
      'مسیریابی مدل‌ها': 'توجيه النماذج',
      'Failover': 'التحويل الاحتياطي',
      'سیاست نشست و ورود': 'سياسة الجلسات وتسجيل الدخول',
      'نقش‌ها و دسترسی‌ها': 'الأدوار والصلاحيات',
      'حریم خصوصی': 'الخصوصية',
      'کلیدهای سرویس': 'مفاتيح الخدمة',
      'سلامت سرویس‌ها': 'سلامة الخدمات',
      'حالت تعمیر': 'وضع الصيانة',
      'قابلیت‌های فعال': 'مفاتيح الميزات',
      'گزارش رویدادها': 'سجلات الأحداث',
      'پشتیبان‌گیری': 'النسخ الاحتياطي',
    },
    zh: {
      'هویت و اطلاعات سایت': '网站身份与信息',
      'زبان و منطقه': '语言与地区',
      'برند و لوگو': '品牌与标志',
      'تنظیمات تاریخ': '日期设置',
      'ارائه‌دهنده و مدل': '服务提供商与模型',
      'سقف مصرف API': 'API 使用限额',
      'مسیریابی مدل‌ها': '模型路由',
      'Failover': '故障切换',
      'سیاست نشست و ورود': '会话与登录策略',
      'نقش‌ها و دسترسی‌ها': '角色与权限',
      'حریم خصوصی': '隐私',
      'کلیدهای سرویس': '服务密钥',
      'سلامت سرویس‌ها': '服务健康状态',
      'حالت تعمیر': '维护模式',
      'قابلیت‌های فعال': '功能开关',
      'گزارش رویدادها': '事件日志',
      'پشتیبان‌گیری': '备份',
    },
  };

  const ROUTINE_TEXT: Record<string, Record<string, string>> = {
    en: {
      'برنامه کاری': 'Work Schedule',
      'نمای یکپارچه‌ای برای تنظیم و مدیریت برنامه کاری و زمان‌بندی فعالیت‌ها': 'A unified space to organize your work plan and schedule activities',
      'عملکرد': 'Performance',
      'نمای یکپارچه‌ای از پیشرفت، کارها و عادت‌های شما': 'An overview of your progress, tasks, and habits',
      'روتین': 'Routine',
      'نمای امروز': 'Today',
      'تقویم': 'Calendar',
      'کارها': 'Tasks',
      'عادت‌ها': 'Habits',
      'اهداف و برنامه‌ها': 'Goals & Plans',
      'آمار و گزارش': 'Insights & Reports',
      'برنامه‌ریزی هوشمند': 'Smart Planning',
      'خانواده و تیم': 'Family & Team',
      'اتصال‌ها و تنظیمات': 'Integrations & Settings',
      'خلاصه امروز': 'Today at a Glance',
      'کارهای زمان‌دار': 'Scheduled Tasks',
      'کارهای بدون زمان': 'Unscheduled Tasks',
      'نمای روزانه': 'Day View',
      'نمای هفتگی': 'Week View',
      'نمای ماهانه': 'Month View',
      'رویدادها و مناسبت‌ها': 'Events & Observances',
      'فهرست کارها': 'Task List',
      'ایجاد کار جدید': 'Create a Task',
      'دسته‌بندی و اولویت': 'Categories & Priority',
      'کارهای عقب‌افتاده': 'Overdue Tasks',
      'عادت‌های من': 'My Habits',
      'ثبت عملکرد روزانه': 'Daily Check-in',
      'برنامه تکرار عادت': 'Habit Schedule',
      'روند پایبندی': 'Habit Consistency',
      'اهداف من': 'My Goals',
      'برنامه هفتگی و ماهانه': 'Weekly & Monthly Plans',
      'نقشه راه ۹۰ روزه': '90-Day Roadmap',
      'گزارش روزانه': 'Daily Report',
      'گزارش هفتگی': 'Weekly Report',
      'زمان و بار کاری': 'Time & Workload',
      'پیشنهاد زمان‌بندی': 'Scheduling Suggestions',
      'اولویت‌بندی هوشمند': 'Smart Prioritization',
      'بازبرنامه‌ریزی پس از تأخیر': 'Reschedule After Delays',
      'فضای خانواده': 'Family Space',
      'فضای سازمان و تیم': 'Organization & Team Space',
      'تقویم‌های بیرونی': 'External Calendars',
      'یادآورها و اعلان‌ها': 'Reminders & Notifications',
      'منطقه زمانی و تنظیمات': 'Time Zone & Preferences',
      'مرور کارها، عادت‌ها و رویدادهای امروز': 'Review today’s tasks, habits, and events',
      'مشاهده اقدام‌های دارای زمان مشخص': 'View tasks with a scheduled time',
      'مرور کارهایی که زمان مشخص ندارند': 'Review tasks without a scheduled time',
      'برنامه و رویدادهای روز': 'Daily schedule and events',
      'مرور برنامه هفتگی': 'Review the weekly schedule',
      'مرور تقویم ماهانه': 'Review the monthly calendar',
      'مدیریت رویدادهای شخصی و مناسبت‌ها': 'Manage personal events and observances',
      'مدیریت کارهای شخصی': 'Manage personal tasks',
      'ثبت یک اقدام تازه': 'Add a new action',
      'سامان‌دهی کارها بر اساس دسته و اولویت': 'Organize tasks by category and priority',
      'مرور کارهای عبورکرده از موعد': 'Review tasks past their due date',
      'ساخت و مدیریت عادت‌های شخصی': 'Create and manage personal habits',
      'ثبت انجام، انجام ناقص یا استراحت': 'Log completion, partial completion, or rest',
      'تنظیم روزها و دفعات تکرار': 'Set recurring days and frequency',
      'مشاهده روند اجرای عادت‌ها': 'Review habit consistency over time',
      'تعریف و پیگیری هدف‌های شخصی': 'Define and track personal goals',
      'تبدیل هدف‌ها به برنامه‌های بازه‌ای': 'Turn goals into time-bound plans',
      'مسیر پیشنهادی رشد فردی': 'Your suggested personal growth path',
      'مرور اقدام‌ها و پیشرفت امروز': 'Review today’s actions and progress',
      'بررسی روند هفته': 'Review weekly progress',
      'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت': 'Review planned time and capacity',
      'پیشنهاد زمان مناسب برای کارها': 'Suggest suitable time slots for tasks',
      'پیشنهاد اولویت بر اساس هدف و موعد': 'Suggest priorities based on goals and due dates',
      'پیشنهاد اصلاح برنامه پس از تغییر شرایط': 'Suggest plan adjustments when circumstances change',
      'برنامه‌ریزی مشترک با اعضای خانواده': 'Plan together with family members',
      'مدیریت کارهای مشترک تیمی': 'Manage shared team tasks',
      'اتصال کنترل‌شده به تقویم‌های دیگر': 'Connect to other calendars with permission',
      'تنظیم زمان و شیوه یادآوری': 'Configure reminder timing and channels',
      'مدیریت تقویم، منطقه زمانی و ترجیحات': 'Manage calendar, time zone, and preferences',
    },
    ar: {
      'برنامه کاری': 'جدول العمل',
      'نمای یکپارچه‌ای برای تنظیم و مدیریت برنامه کاری و زمان‌بندی فعالیت‌ها': 'مساحة موحدة لتنظيم خطة العمل وجدولة الأنشطة',
      'عملکرد': 'الأداء',
      'نمای یکپارچه‌ای از پیشرفت، کارها و عادت‌های شما': 'نظرة شاملة على تقدمك ومهامك وعاداتك',
      'روتین': 'الروتين',
      'نمای امروز': 'اليوم',
      'تقویم': 'التقويم',
      'کارها': 'المهام',
      'عادت‌ها': 'العادات',
      'اهداف و برنامه‌ها': 'الأهداف والخطط',
      'آمار و گزارش': 'الإحصاءات والتقارير',
      'برنامه‌ریزی هوشمند': 'التخطيط الذكي',
      'خانواده و تیم': 'العائلة والفريق',
      'اتصال‌ها و تنظیمات': 'التكاملات والإعدادات',
      'خلاصه امروز': 'ملخص اليوم',
      'کارهای زمان‌دار': 'المهام المجدولة',
      'کارهای بدون زمان': 'المهام غير المجدولة',
      'نمای روزانه': 'العرض اليومي',
      'نمای هفتگی': 'العرض الأسبوعي',
      'نمای ماهانه': 'العرض الشهري',
      'رویدادها و مناسبت‌ها': 'الأحداث والمناسبات',
      'فهرست کارها': 'قائمة المهام',
      'ایجاد کار جدید': 'إنشاء مهمة',
      'دسته‌بندی و اولویت': 'التصنيفات والأولوية',
      'کارهای عقب‌افتاده': 'المهام المتأخرة',
      'عادت‌های من': 'عاداتي',
      'ثبت عملکرد روزانه': 'التسجيل اليومي',
      'برنامه تکرار عادت': 'جدول تكرار العادة',
      'روند پایبندی': 'اتساق العادات',
      'اهداف من': 'أهدافي',
      'برنامه هفتگی و ماهانه': 'الخطط الأسبوعية والشهرية',
      'نقشه راه ۹۰ روزه': 'خطة ٩٠ يومًا',
      'گزارش روزانه': 'التقرير اليومي',
      'گزارش هفتگی': 'التقرير الأسبوعي',
      'زمان و بار کاری': 'الوقت وعبء العمل',
      'پیشنهاد زمان‌بندی': 'اقتراحات الجدولة',
      'اولویت‌بندی هوشمند': 'تحديد الأولويات الذكي',
      'بازبرنامه‌ریزی پس از تأخیر': 'إعادة التخطيط بعد التأخير',
      'فضای خانواده': 'مساحة العائلة',
      'فضای سازمان و تیم': 'مساحة المؤسسة والفريق',
      'تقویم‌های بیرونی': 'التقويمات الخارجية',
      'یادآورها و اعلان‌ها': 'التذكيرات والإشعارات',
      'منطقه زمانی و تنظیمات': 'المنطقة الزمنية والتفضيلات',
      'مرور کارها، عادت‌ها و رویدادهای امروز': 'مراجعة مهام اليوم وعاداته وأحداثه',
      'مشاهده اقدام‌های دارای زمان مشخص': 'عرض المهام ذات الوقت المحدد',
      'مرور کارهایی که زمان مشخص ندارند': 'مراجعة المهام غير محددة الوقت',
      'برنامه و رویدادهای روز': 'جدول اليوم وأحداثه',
      'مرور برنامه هفتگی': 'مراجعة الجدول الأسبوعي',
      'مرور تقویم ماهانه': 'مراجعة التقويم الشهري',
      'مدیریت رویدادهای شخصی و مناسبت‌ها': 'إدارة الأحداث الشخصية والمناسبات',
      'مدیریت کارهای شخصی': 'إدارة المهام الشخصية',
      'ثبت یک اقدام تازه': 'إضافة إجراء جديد',
      'سامان‌دهی کارها بر اساس دسته و اولویت': 'تنظيم المهام حسب التصنيف والأولوية',
      'مرور کارهای عبورکرده از موعد': 'مراجعة المهام المتجاوزة لموعدها',
      'ساخت و مدیریت عادت‌های شخصی': 'إنشاء العادات الشخصية وإدارتها',
      'ثبت انجام، انجام ناقص یا استراحت': 'تسجيل الإنجاز أو الإنجاز الجزئي أو الراحة',
      'تنظیم روزها و دفعات تکرار': 'تحديد أيام التكرار وعدد مرات التنفيذ',
      'مشاهده روند اجرای عادت‌ها': 'مراجعة انتظام تنفيذ العادات',
      'تعریف و پیگیری هدف‌های شخصی': 'تحديد الأهداف الشخصية ومتابعتها',
      'تبدیل هدف‌ها به برنامه‌های بازه‌ای': 'تحويل الأهداف إلى خطط زمنية',
      'مسیر پیشنهادی رشد فردی': 'مسار النمو الشخصي المقترح',
      'مرور اقدام‌ها و پیشرفت امروز': 'مراجعة إجراءات اليوم والتقدم',
      'بررسی روند هفته': 'مراجعة التقدم الأسبوعي',
      'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت': 'مراجعة الوقت المخطط والقدرة الاستيعابية',
      'پیشنهاد زمان مناسب برای کارها': 'اقتراح أوقات مناسبة للمهام',
      'پیشنهاد اولویت بر اساس هدف و موعد': 'اقتراح الأولويات وفق الأهداف والمواعيد',
      'پیشنهاد اصلاح برنامه پس از تغییر شرایط': 'اقتراح تعديل الخطة عند تغير الظروف',
      'برنامه‌ریزی مشترک با اعضای خانواده': 'التخطيط المشترك مع أفراد العائلة',
      'مدیریت کارهای مشترک تیمی': 'إدارة مهام الفريق المشتركة',
      'اتصال کنترل‌شده به تقویم‌های دیگر': 'الاتصال بتقويمات أخرى بموافقة المستخدم',
      'تنظیم زمان و شیوه یادآوری': 'ضبط توقيت التذكير وطريقته',
      'مدیریت تقویم، منطقه زمانی و ترجیحات': 'إدارة التقويم والمنطقة الزمنية والتفضيلات',
    },
    zh: {
      'برنامه کاری': '工作安排',
      'نمای یکپارچه‌ای برای تنظیم و مدیریت برنامه کاری و زمان‌بندی فعالیت‌ها': '用于组织工作计划和安排活动时间的统一空间',
      'عملکرد': '表现',
      'نمای یکپارچه‌ای از پیشرفت، کارها و عادت‌های شما': '全面查看你的进展、任务和习惯',
      'روتین': '日常规划',
      'نمای امروز': '今日',
      'تقویم': '日历',
      'کارها': '任务',
      'عادت‌ها': '习惯',
      'اهداف و برنامه‌ها': '目标与计划',
      'آمار و گزارش': '统计与报告',
      'برنامه‌ریزی هوشمند': '智能规划',
      'خانواده و تیم': '家庭与团队',
      'اتصال‌ها و تنظیمات': '连接与设置',
      'خلاصه امروز': '今日概览',
      'کارهای زمان‌دار': '已安排时间的任务',
      'کارهای بدون زمان': '未安排时间的任务',
      'نمای روزانه': '日视图',
      'نمای هفتگی': '周视图',
      'نمای ماهانه': '月视图',
      'رویدادها و مناسبت‌ها': '事件与纪念日',
      'فهرست کارها': '任务列表',
      'ایجاد کار جدید': '创建任务',
      'دسته‌بندی و اولویت': '分类与优先级',
      'کارهای عقب‌افتاده': '逾期任务',
      'عادت‌های من': '我的习惯',
      'ثبت عملکرد روزانه': '每日记录',
      'برنامه تکرار عادت': '习惯重复计划',
      'روند پایبندی': '习惯坚持趋势',
      'اهداف من': '我的目标',
      'برنامه هفتگی و ماهانه': '每周与每月计划',
      'نقشه راه ۹۰ روزه': '90 天路线图',
      'گزارش روزانه': '每日报告',
      'گزارش هفتگی': '每周报告',
      'زمان و بار کاری': '时间与工作量',
      'پیشنهاد زمان‌بندی': '时间安排建议',
      'اولویت‌بندی هوشمند': '智能优先级排序',
      'بازبرنامه‌ریزی پس از تأخیر': '延迟后的重新规划',
      'فضای خانواده': '家庭空间',
      'فضای سازمان و تیم': '组织与团队空间',
      'تقویم‌های بیرونی': '外部日历',
      'یادآورها و اعلان‌ها': '提醒与通知',
      'منطقه زمانی و تنظیمات': '时区与偏好设置',
      'مرور کارها، عادت‌ها و رویدادهای امروز': '查看今日任务、习惯和事件',
      'مشاهده اقدام‌های دارای زمان مشخص': '查看已安排时间的任务',
      'مرور کارهایی که زمان مشخص ندارند': '查看未安排时间的任务',
      'برنامه و رویدادهای روز': '每日安排与事件',
      'مرور برنامه هفتگی': '查看每周安排',
      'مرور تقویم ماهانه': '查看月历',
      'مدیریت رویدادهای شخصی و مناسبت‌ها': '管理个人事件与纪念日',
      'مدیریت کارهای شخصی': '管理个人任务',
      'ثبت یک اقدام تازه': '添加新行动',
      'سامان‌دهی کارها بر اساس دسته و اولویت': '按类别和优先级整理任务',
      'مرور کارهای عبورکرده از موعد': '查看已逾期任务',
      'ساخت و مدیریت عادت‌های شخصی': '创建和管理个人习惯',
      'ثبت انجام، انجام ناقص یا استراحت': '记录完成、部分完成或休息',
      'تنظیم روزها و دفعات تکرار': '设置重复日期与频率',
      'مشاهده روند اجرای عادت‌ها': '查看习惯执行趋势',
      'تعریف و پیگیری هدف‌های شخصی': '设定并跟踪个人目标',
      'تبدیل هدف‌ها به برنامه‌های بازه‌ای': '将目标转化为阶段计划',
      'مسیر پیشنهادی رشد فردی': '个人成长建议路径',
      'مرور اقدام‌ها و پیشرفت امروز': '回顾今日行动与进展',
      'بررسی روند هفته': '查看每周进展',
      'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت': '分析计划时间与工作容量',
      'پیشنهاد زمان مناسب برای کارها': '为任务建议合适时段',
      'پیشنهاد اولویت بر اساس هدف و موعد': '根据目标和截止日期建议优先级',
      'پیشنهاد اصلاح برنامه پس از تغییر شرایط': '情况变化后建议调整计划',
      'برنامه‌ریزی مشترک با اعضای خانواده': '与家庭成员共同规划',
      'مدیریت کارهای مشترک تیمی': '管理团队协作任务',
      'اتصال کنترل‌شده به تقویم‌های دیگر': '经授权连接其他日历',
      'تنظیم زمان و شیوه یادآوری': '设置提醒时间与方式',
      'مدیریت تقویم، منطقه زمانی و ترجیحات': '管理日历、时区与偏好设置',
    },
  };

  const label = (value: string) => {
    if (value === 'روتین') {
      return locale === 'en' ? 'Routine' : locale === 'ar' ? 'الروتين' : locale === 'zh' ? '日常规划' : 'روتین';
    }
    const audienceLabels: Record<string, Record<string, string>> = {
      fa: { 'تست عمومی': 'تست عمومی', 'دانش‌آموزان و دانشجویان': 'دانش‌آموزان و دانشجویان', 'کارمندان و مدیران': 'کارمندان و مدیران', 'کسب‌وکارها و سازمان‌ها': 'کسب‌وکارها و سازمان‌ها', 'تست تخصصی': 'تست تخصصی' },
      en: { 'تست عمومی': 'General', 'دانش‌آموزان و دانشجویان': 'Students', 'کارمندان و مدیران': 'Employees & managers', 'کسب‌وکارها و سازمان‌ها': 'Businesses & organizations', 'تست تخصصی': 'Specialized tests' },
      ar: { 'تست عمومی': 'الاختبارات العامة', 'دانش‌آموزان و دانشجویان': 'الطلاب والجامعات', 'کارمندان و مدیران': 'الموظفون والمديرون', 'کسب‌وکارها و سازمان‌ها': 'الشركات والمؤسسات', 'تست تخصصی': 'اختبارات متخصصة' },
      zh: { 'تست عمومی': '通用测评', 'دانش‌آموزان و دانشجویان': '学生测评', 'کارمندان و مدیران': '员工与管理者', 'کسب‌وکارها و سازمان‌ها': '企业与组织', 'تست تخصصی': '专业测评' },
    };
    if (audienceLabels[locale]?.[value]) return audienceLabels[locale][value];
    const routineTranslation = ROUTINE_TEXT[locale]?.[value];
    if (routineTranslation) return routineTranslation;
    const developerTranslation =
      DEVELOPER_TEXT[locale]?.[value] ??
      DEVELOPER_DETAIL_TEXT[locale]?.[value] ??
      ASSESSMENT_TEXT[locale]?.[value];

    if (developerTranslation) return developerTranslation;

    const translated = t('dashboard', value);
    return translated === value && locale === 'en'
      ? EN_TEXT[value] ?? translated
      : translated;      

  };

  const submenuPinLabel = isSubmenuPinned
    ? locale === 'fa' ? 'آزاد کردن زیرمجموعه‌ها'
      : locale === 'ar' ? 'إلغاء تثبيت القوائم الفرعية'
      : locale === 'zh' ? '取消固定子菜单'
      : 'Unpin submenu'
    : locale === 'fa' ? 'ثابت کردن زیرمجموعه‌ها'
      : locale === 'ar' ? 'تثبيت القوائم الفرعية'
      : locale === 'zh' ? '固定子菜单'
      : 'Pin submenu';

  if (authStatus !== 'authorized') {
    return (
      <div
        dir={direction}
        className="flex min-h-screen items-center justify-center bg-[#f5f6f8] px-4 text-[#252b38]"
      >
        <div className="w-full max-w-sm rounded-xl border border-[#d4d8e0] bg-white p-6 text-center shadow-sm">
          {authStatus === 'checking' ? (
            <>
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#d4d8e0] border-t-[#0862d9]" />
              <p className="text-sm font-medium">
                {t('dashboard', 'authChecking')}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold">
                {t('dashboard', 'authFailed')}
              </p>
              <p className="mt-2 text-xs leading-6 text-[#687386]">
                {t('dashboard', 'authRetryHelp')}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-[#0862d9] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0754ba]"
              >
                {t('dashboard', 'retry')}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={shellRef} dir={direction} className="tk-dashboard-shell min-h-screen bg-[#e0e3e8] text-[#252b38]">
      <header ref={headerRef} className="sticky top-0 z-[100] shadow-sm">
        <div
          dir={direction === 'ltr' ? 'rtl' : 'ltr'}
          className="relative z-[110] flex min-h-[58px] items-center justify-between gap-3 bg-[#0862d9] px-3 text-white sm:px-6"
        >
          <Link
            href="/dashboard"
            dir="ltr"
            className="flex shrink-0 items-center gap-2 text-sm font-bold"
          >
            <img
              src="/logo.png"
              alt="Tookepa"
              className="h-9 w-9 rounded-md object-contain"
            />
            <span>Tookepa</span>
          </Link>

          <div
            dir={direction}
            className="flex flex-row shrink-0 items-center gap-0"
          >
            <Link
              href="/profile"
              dir={direction}
              title={label('حساب کاربری')}
              className="flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-2 text-right"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#83205e] text-sm font-bold">T</span>
              <span className="hidden text-right text-xs sm:block">
                <span className="block text-right font-bold">{label('حساب کاربری')}</span>
                <span className="mt-0.5 block text-right text-[10px] text-white/70">Tookepa</span>
              </span>
            </Link>

            <LanguageSwitcher />

            <div className="relative flex shrink-0 items-center">
              <button
                type="button"
                aria-label={t('dashboard', 'notifications')}
                title={t('dashboard', 'notifications')}
                aria-expanded={isNotificationsOpen}
                aria-haspopup="true"
                onClick={() => setIsNotificationsOpen((open) => !open)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-white transition hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                  <path d="M10 21h4" />
                </svg>
              </button>

              {isNotificationsOpen && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute end-3 top-[calc(100%+4px)] z-[61] h-2 w-2 rotate-45 border-l border-t border-[#d4d8e0] bg-[#eef0f4]"
                  />
                  <div
                    dir={direction}
                    role="status"
                    aria-live="polite"
                    className={`absolute ${direction === 'rtl' ? 'right-0' : 'left-0'} top-full z-[60] mt-2 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-md border border-[#d4d8e0] bg-[#eef0f4] p-4 text-[#202633] shadow-md sm:w-80`}
                  >
                    <div className="flex items-center gap-2 border-b border-[#d4d8e0] pb-3">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#0862d9]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                        <path d="M10 21h4" />
                      </svg>
                      <span className="text-xs font-bold">
                        {t('dashboard', 'notifications')}
                      </span>
                    </div>

                    <div className="flex flex-col items-center px-2 py-6 text-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#8791a2]">
                        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5z" />
                          <path d="M8 9h8M8 13h5" />
                          <path d="m15.5 17 1.5 1.5 3-3" />
                        </svg>
                      </div>
                      <p dir={direction} className="w-full text-center text-xs font-semibold">
                        {t('dashboard', 'noNotifications')}
                      </p>
                      <p dir={direction} className="mt-1 w-full text-center text-[11px] text-[#737d8d]">
                        {t('dashboard', 'notificationsHelp')}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              aria-label={t('dashboard', 'logout')}
              title={t('dashboard', 'logout')}
              onClick={() => setIsLogoutConfirmOpen(true)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#ff4545] transition hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v10" />
                <path d="M5.6 5.6a9 9 0 1 0 12.8 0" />
              </svg>
            </button>

            {isLogoutConfirmOpen && (
              <div
                className={"fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm " + (isLogoutDialogClosing ? "tk-modal-is-closing" : "tk-modal-is-opening")}
                dir={direction}
              >
                <section
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="logout-dialog-title"
                  aria-describedby="logout-dialog-description"
                  className="w-full max-w-sm rounded-xl border border-[#d4d8e0] bg-white p-5 text-[#252b38] shadow-2xl"
                >
                  <div className="mb-4 flex justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#e04444]">
                      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2v10" />
                        <path d="M5.6 5.6a9 9 0 1 0 12.8 0" />
                      </svg>
                    </div>
                  </div>

                  <h2
                    id="logout-dialog-title"
                    className="text-center text-sm font-bold"
                  >
                    {t('dashboard', 'logoutConfirmTitle')}
                  </h2>

                  <p
                    id="logout-dialog-description"
                    className="mt-3 text-center text-xs leading-6 text-[#687386]"
                  >
                    {t('dashboard', 'logoutConfirmMessage')}
                  </p>

                  <div className="mt-6 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        closeLogoutDialog();
                        window.setTimeout(() => {
                          logout();
                          router.replace('/login');
                        }, 480);
                      }}
                      className="min-w-24 rounded-lg bg-[#0862d9] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0754ba]"
                    >
                      {t('dashboard', 'logoutYes')}
                    </button>

                    <button
                      type="button"
                      onClick={closeLogoutDialog}
                      className="min-w-24 rounded-lg border border-[#d4d8e0] bg-white px-4 py-2.5 text-xs font-semibold text-[#303846] transition hover:bg-[#f3f5f8]"
                    >
                      {t('dashboard', 'logoutNo')}
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>

        <div
          className={`tk-ribbon-workspace${isSubmenuPinned ? ' is-pinned' : ''}`}
          onMouseEnter={() => setIsRibbonHovered(true)}
          onMouseLeave={() => setIsRibbonHovered(false)}
        >
        <nav
          dir={direction}
          aria-label={t('dashboard', 'workspaceSections')}
          className="relative z-10 flex items-stretch gap-0 overflow-x-auto bg-[#0862d9] px-2 pt-2 text-white sm:px-4"
        >
          {RIBBON_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setOpenRibbonMenu(null);
              }}
              onMouseEnter={() => {
                setActiveTab(tab.id);
                setOpenRibbonMenu(null);
              }}
              aria-pressed={activeTab === tab.id}
              className={`relative inline-flex min-h-[30px] shrink-0 items-center justify-center gap-1 leading-none border-x border-transparent px-3 text-[12px] font-semibold transition sm:px-4 sm:text-sm ${
                activeTab === tab.id && (isSubmenuPinned || isRibbonHovered)
                  ? 'rounded-t-md bg-[#edeef3] text-[#202633]'
                  : 'text-white/95'
              }`}
            >
              <span className="inline-flex h-5 flex-row items-center gap-1">
                <RibbonTabIcon tab={tab.id} />
                <span className="inline-flex h-5 items-center leading-5">{label(tab.label)}</span>
              </span>
            </button>
            ))}
        </nav>
        <div
          ref={submenuRef}
          dir={direction}
          className="tk-ribbon-submenu relative flex min-h-0 items-start gap-1 overflow-x-auto border-b border-[#d8dce4] bg-[#edeef3] m-0 px-2 py-1 sm:px-4"
        >
          {RIBBON_GROUPS[activeTab].map((group) => (
            <section
              key={group.title}
              className={`flex min-h-[72px] shrink-0 self-start flex-col px-1 ${
                activeTab === 'developer' && group.title === 'تنظیمات عمومی سایت'
                  ? 'w-fit min-w-0'
                  : activeTab === 'developer'
                    ? 'w-fit min-w-0'
                    : 'w-fit min-w-0'
              } ${
                'tk-ribbon-separator tk-ribbon-separator--group'
              } last:border-0`}
            >
              <div className="flex min-h-[72px] items-stretch gap-1">
                {(group.columns ?? (group.commands ?? []).map((command) => ({
                  kind: 'large' as const,
                  command,
                }))).map((column, columnIndex) => {
                  if (column.kind === 'inline') {
                    return (
                      <div key={`inline-${columnIndex}`} className="flex min-w-max flex-row items-center gap-1 px-1">
                        {column.commands.map((command) => {
                          const isSelected = command.audience
                            ? selectedAssessmentAudience === command.audience
                            : false;
                          const buttonClass = `inline-flex min-h-9 shrink-0 items-center justify-center gap-1 rounded-md border px-2.5 py-1 text-center text-[11px] font-semibold leading-4 transition sm:px-3 sm:text-xs ${
                            command.disabled
                              ? 'cursor-not-allowed border-[#d8dce4] bg-[#e5e7ec] text-[#9298a3]'
                              : isSelected
                                ? 'border-[#39296a]/25 bg-white text-[#39296a] shadow-sm'
                                : 'border-transparent bg-transparent text-[#303846] hover:text-[#0862d9]'
                          }`;
                          const content = (
                            <>
                              <RibbonCommandIcon icon={getRibbonCommandIcon(activeTab, command.label)} />
                              <span>{label(command.label)}</span>
                            </>
                          );
                          if (command.audience) {
                            return (
                              <button
                                key={command.label}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  setSelectedAssessmentAudience(command.audience ?? null);
                                  setActiveTab('tests');
                                  if (pathname !== '/dashboard') router.push('/dashboard');
                                }}
                                title={label(command.description)}
                                className={buttonClass}
                              >
                                {content}
                              </button>
                            );
                          }
                          return (
                            <button
                              key={command.label}
                              type="button"
                              disabled={command.disabled}
                              title={label(command.description)}
                              className={buttonClass}
                            >
                              {content}
                            </button>
                          );
                        })}
                      </div>
                    );
                  }

                  if (column.kind === 'compact') {
                    return (
                      <div
                        key={`compact-${columnIndex}`}
                        className="flex w-fit min-w-0 self-stretch flex-col gap-0"
                      >
                        {column.commands.map((command, commandIndex) => {
                          const menuKey = `${activeTab}:${group.title}:${command.label}`;
                          const hasOptions = Boolean(command.options?.length);
                          const isMenuOpen = openRibbonMenu === menuKey;
                          const isSelected = command.audience
                            ? selectedAssessmentAudience === command.audience
                            : false;

                          return (
                            <div key={command.label} className="relative flex min-w-0">
                              <button
                                type="button"
                                disabled={Boolean(command.disabled && !hasOptions)}
                                aria-pressed={command.audience ? isSelected : undefined}
                                aria-haspopup={hasOptions ? 'menu' : undefined}
                                aria-expanded={hasOptions ? isMenuOpen : undefined}
                                onClick={
                                  command.audience
                                    ? () => {
                                        setSelectedAssessmentAudience(command.audience ?? null);
                                        setActiveTab('tests');
                                        if (pathname !== '/dashboard') router.push('/dashboard');
                                      }
                                    : hasOptions
                                      ? () => setOpenRibbonMenu(isMenuOpen ? null : menuKey)
                                      : command.href
                                        ? () => router.push(command.href as string)
                                        : undefined
                                }
                                title={label(command.description)}
                                className={`flex w-full min-w-0 items-center gap-1 rounded-md px-2 py-0.5 text-start text-[11px] font-semibold leading-4 transition sm:text-[12px] ${
                                  command.disabled && !hasOptions
                                    ? 'cursor-not-allowed text-[#9298a3]'
                                    : isSelected
                                      ? 'bg-white text-[#39296a] shadow-sm'
                                      : 'text-[#303846] hover:text-[#0862d9]'
                                }`}
                              >
                                <RibbonCommandIcon icon={getRibbonCommandIcon(activeTab, command.label)} />
                                <span className="min-w-0 flex-1 text-start">{label(command.label)}</span>
                                {hasOptions && (
                                  <svg viewBox="0 0 12 12" className={`h-3 w-3 shrink-0 ${isMenuOpen ? 'rotate-180' : ''}`} fill="currentColor" aria-hidden="true">
                                    <path d="M2 4.25 6 8l4-3.75H2Z" />
                                  </svg>
                                )}
                              </button>
                              {hasOptions && isMenuOpen && (
                                <div dir={direction} role="menu" className="absolute start-0 top-full z-30 mt-1 grid grid-flow-col grid-rows-3 grid-cols-2 gap-1 rounded-md border border-[#d4d8e0] bg-white p-1.5 shadow-md">
                                  {command.options?.map((option) => (
                                    <button key={option.label} type="button" role="menuitem" disabled={option.disabled} className="flex min-h-8 min-w-0 items-center rounded px-2 py-1 text-start text-[11px] leading-4 text-[#9298a3] cursor-not-allowed">
                                      {label(option.label)}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  }

                  const command = column.command;
                  const className = `flex min-h-[72px] min-w-[76px] flex-col items-center justify-center rounded-md px-1 py-1 text-center transition ${
                    command.disabled
                      ? 'cursor-not-allowed text-[#9298a3]'
                      : 'text-[#303846] hover:text-[#0862d9]'
                  }`;

                  const content = (
                    <>
                      <span className="mb-1 flex h-10 w-10 shrink-0 items-center justify-center">
                        <RibbonCommandIcon icon={getRibbonCommandIcon(activeTab, command.label)} size="large" />
                      </span>
                      <span className="text-[11px] font-semibold leading-4 sm:text-[12px]">{label(command.label)}</span>
                    </>
                  );

                  if (command.audience) {
                    const audienceLabel = command.label;
                    const isSelected = selectedAssessmentAudience === command.audience;
                    return (
                      <button
                        key={command.label}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedAssessmentAudience(command.audience ?? null);
                          setActiveTab('tests');
                          if (pathname !== '/dashboard') router.push('/dashboard');
                        }}
                        title={label(command.description)}
                        className={className + (isSelected ? ' bg-white text-[#39296a] ring-1 ring-[#39296a]/20' : '')}
                      >
                        {content}
                      </button>
                    );
                  }

                  return command.href ? (
                    <Link
                      key={command.label}
                      href={command.href}
                      title={label(command.description)}
                      className={className}
                      onClick={(event) => {
                        event.preventDefault();
                        router.push(command.href as string);
                      }}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button key={command.label} type="button" disabled={command.disabled} title={label(command.description)} className={className}>
                      {content}
                    </button>
                  );
                })}
              </div>
              {!(activeTab === 'growth' && group.title === 'عملکرد') && (
                <div className="pt-1 text-center text-[10px] font-medium leading-4 text-[#777f8d]">
                  {label(group.title)}
                </div>
              )}
            </section>
          ))}
          <button
            type="button"
            className="tk-ribbon-pin"
            aria-label={submenuPinLabel}
            title={submenuPinLabel}
            aria-pressed={isSubmenuPinned}
            onClick={() => setIsSubmenuPinned((pinned) => !pinned)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 3h8l-1.5 5 3 3v2H6.5v-2l3-3L8 3Z" />
              <path d="M12 13v8" />
            </svg>
          </button>
        </div>
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100vh-223px)] w-full max-w-[1800px] px-4 py-5 sm:px-5 sm:py-6">
        <div className="tk-dashboard-workspace">
          <div className="tk-dashboard-page-content">
            {pathname === '/dashboard' && activeTab === 'tests' && selectedAssessmentAudience && (
              <AssessmentAudienceCards audience={selectedAssessmentAudience} locale={locale} direction={direction} />
            )}
            {!(pathname === '/dashboard' && activeTab === 'tests' && selectedAssessmentAudience) && children}
          </div>
          {DASHBOARD_CHAT_ENABLED && (
            <aside className="tk-persistent-chat-panel">
              <MessagesWorkspace />
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}

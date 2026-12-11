// Small stroke icons (24×24 grid), sized by the caller via className.

type P = { className?: string };
const base = (d: string) =>
  function Icon({ className = "h-4 w-4" }: P) {
    return (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={d} />
      </svg>
    );
  };

export const HomeIcon = base("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z");
export const PlusIcon = base("M12 5v14M5 12h14");
export const ShieldIcon = base("M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6l-7-3z");
export const UsersIcon = base(
  "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
);
export const BoxIcon = base("M21 8 12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8");
export const HistoryIcon = base("M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3");
export const ChartIcon = base("M4 20V10M10 20V4M16 20v-7M22 20H2");
export const ClockIcon = base("M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z");
export const PenIcon = base("M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4");
export const CheckIcon = base("M5 12.5 10 17 19 7");
export const AlertIcon = base("M12 9v4M12 17h.01M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z");
export const TruckIcon = base("M3 7h11v9H3zM14 10h4l3 3v3h-7M7.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z");
export const InboxIcon = base("M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6l2-8z");
export const PrintIcon = base("M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z");
export const LogoutIcon = base("M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10");
export const ArrowRightIcon = base("M5 12h14M13 6l6 6-6 6");
export const BellIcon = base(
  "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"
);
export const BellOffIcon = base(
  "M8.7 3.7A6 6 0 0 1 18 8c0 2.3.3 4 .8 5.3M17 17H3s3-2 3-9c0-.6.1-1.2.2-1.7M10.3 21a1.94 1.94 0 0 0 3.4 0M2 2l20 20"
);
export const CheckCircleIcon = base(
  "M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14.01l-3-3"
);

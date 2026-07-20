import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function RefreshIcon(props: IconProps) {
  return <svg {...common} {...props}><path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M18.5 9A7 7 0 0 0 6 6.5L4 11M20 13l-2 4.5A7 7 0 0 1 5.5 15"/></svg>;
}

export function CalendarIcon(props: IconProps) {
  return <svg {...common} {...props}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>;
}

export function ChartIcon(props: IconProps) {
  return <svg {...common} {...props}><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></svg>;
}

export function InfoIcon(props: IconProps) {
  return <svg {...common} {...props}><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>;
}

export function ChevronIcon(props: IconProps) {
  return <svg {...common} {...props}><path d="m9 18 6-6-6-6"/></svg>;
}

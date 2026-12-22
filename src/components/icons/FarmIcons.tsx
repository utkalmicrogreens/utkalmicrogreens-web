import type { SVGProps } from 'react';

// Core silhouettes adapted from Lucide (see public/lucide-license.txt).
// Utility strokes inherit colour. Brand artwork lives separately in UtkalIcons.
type Props = SVGProps<SVGSVGElement> & { size?: number | string; active?: boolean };

function icon(path: string, rotation = 0, tintPath = path) {
  return function FarmIcon({ size = 24, strokeWidth = 2, active = false, ...props }: Props) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true" focusable="false" {...props}>
        {active && <path d={tintPath} fill="currentColor" fillOpacity={0.18} stroke="none" />}
        <path d={path} transform={rotation ? `rotate(${rotation} 12 12)` : undefined} />
      </svg>
    );
  };
}

const circle = (x: number, y: number, r: number) =>
  `M${x} ${y-r}a${r} ${r} 0 1 1 0 ${2*r}a${r} ${r} 0 1 1 0 ${-2*r}Z`;

const ring = circle(12, 12, 9);
const tick = 'M7 12L11 16L17 9';

export const Clock = icon(ring + 'M12 8V12L15 14');
export const Heart = icon('M12 20.5C10 19 3 14.5 3 9A5 5 0 0 1 12 6A5 5 0 0 1 21 9C21 14.5 14 19 12 20.5Z');
export const Home = icon('M3 11L10.5 4Q12 2.6 13.5 4L21 11M5 10V19Q5 21 7 21H17Q19 21 19 19V10');
export const Leaf = icon('M6 18C1 8 12 7 20 4C20 14 17 20 6 18ZM4 20L14 11');
export const Mail = icon('M5 5H19Q21 5 21 7V17Q21 19 19 19H5Q3 19 3 17V7Q3 5 5 5ZM3 7L12 13L21 7');
export const MapPin = icon('M12 21C10 19 5 14 5 10A7 7 0 0 1 19 10C19 14 14 19 12 21Z' + circle(12, 10, 2.5));
export const MessageCircle = icon('M7 18L3 20L4 15Q3 13 3 11.5C3 1.5 21 1.5 21 11.5Q21 19 12 19Q9 19 7 18Z');
export const Package = icon('M3 8L12 3L21 8V16L12 21L3 16ZM3 8L12 13L21 8M12 13V21M7.5 5.5L16.5 10.5');
export const Phone = icon('M3 3H8L10 8L7 11L13 17L16 14L21 16V21H17C10 20 4 14 3 7Z');
export const Search = icon(circle(10.5, 10.5, 7) + 'M16 16L20.5 20.5');
export const ShieldCheck = icon('M12 3L20 6V11Q20 17 12 21Q4 17 4 11V6Z' + tick);
// Only the body fills when the basket contains produce.
const basket = 'M4 10L5.5 18A3 3 0 0 0 8.5 20.5H15.5A3 3 0 0 0 18.5 18L20 10Z';
export const ShoppingBag = icon(basket + 'M3 10H21M6 10L10 4M18 10L14 4M10 14V17M14 14V17', 0, basket);
export const Sprout = icon('M12 20V13L16 5L21 3L20 10L12 13L7 7L3 6L4 12L12 15M5 21H19');
export const Store = icon('M6 4H18L21 10Q19 14 16 11Q12 14 8 11Q5 14 3 10ZM5 13V19Q5 21 7 21H17Q19 21 19 19V13M8 11L10 4M16 11L14 4');
export const Truck = icon('M4 17H3V5H14V17H9M14 9H18L21 13V17H20' + circle(6.5, 18, 2.5) + circle(17.5, 18, 2.5));
export const User = icon(circle(12, 7, 4) + 'M4 21C4 12 20 12 20 21');

const arrow = 'M3 12H21M14 5L21 12L14 19';
const bend = 'M5 9L12 16L19 9';
const person = circle(9, 7, 4) + 'M3 21V17L6 14H12L16 17V21Z';
const crate = 'M3 7L12 3L21 7L12 12ZM3 7V17L12 21V12M21 7V11';
const page = 'M4 3H20V21H4Z';
const board = 'M7 5H4V21H20V5H16M8 3H16V7H8Z';
const flake = 'M12 3V21M4 7L20 17M4 17L20 7M9 4L12 6L15 4M9 20L12 18L15 20M4 10L7 9V6M17 18V15L20 14M4 14L7 15V18M17 6V9L20 10';
const eye = 'M3 12Q12 -1 21 12Q12 25 3 12Z' + circle(12, 12, 3);
const refresh = 'M4 9A8.5 8.5 0 1 1 5 17M3 4V10H9';

export const ArrowRight = icon(arrow);
export const ArrowLeft = icon(arrow, 180);
export const ArrowUp = icon(arrow, -90);
export const ArrowDown = icon(arrow, 90);
export const ArrowUpDown = icon('M7 19L7 3L3 8M7 3L11 7M17 5V21L13 17M17 21L21 16');
export const ChevronDown = icon(bend);
export const ChevronLeft = icon(bend, 90);
export const ChevronRight = icon(bend, -90);
export const Check = icon('M3 12L9 18L21 5');
export const CheckCircle2 = icon(ring + tick);
export const Plus = icon('M4 12H20M12 4V20');
export const Minus = icon('M4 12H20');
export const X = icon('M5 5L19 19M19 5L5 19');
export const Menu = icon('M3 5H21M9 12H21M3 19H21');
export const Play = icon('M6 3L21 12L6 21Z');
export const Pause = icon('M7 4V20M17 4V20');
export const Loader2 = icon('M12 3A9 9 0 1 0 21 12');
export const RefreshCw = icon(refresh + 'M21 20V14H15', 180);
export const RotateCcw = icon(refresh);
export const ExternalLink = icon('M10 5H3V21H19V14M10 14L21 3H14M21 3V10');
export const Upload = icon('M12 16V3L6 9M12 3L18 9M3 16V21H21V16');
export const LogIn = icon('M13 3H17A4 4 0 0 1 21 7V17A4 4 0 0 1 17 21H13M3 12H14M10 8L14 12L10 16');
export const LogOut = icon('M11 3H7A4 4 0 0 0 3 7V17A4 4 0 0 0 7 21H11M10 12H21M17 8L21 12L17 16');
export const Share2 = icon('M8 11L16 6M8 13L16 18' + circle(5.5,12,2.5) + circle(18,5.5,2.5) + circle(18,18.5,2.5));
export const Eye = icon(eye);
export const EyeOff = icon(eye + 'M3 3L21 21');
export const UserCheck = icon(person + 'M15 9L18 12L21 6');
export const UserPlus = icon(person + 'M16 9H21M19 6V12');
export const Users = icon(person + 'M16 4Q23 7 17 12M18 14Q21 15 21 20');
export const Lock = icon('M4 10H20V21H4ZM7 10V8A5 5 0 0 1 17 8V10M12 14V16');
export const KeyRound = icon('M12 12C2 15 0 3 8 3Q16 3 14 10L21 18L18 21L15 19L17 17ZM7 7L8 8');
export const Star = icon('M12 3L15 9H21L17 14L18 21L12 18L6 21L7 14L3 9H9Z');
export const AlertCircle = icon(ring + 'M12 7V13M12 17V17.2');
export const Info = icon(ring + 'M12 7V7.2M11 11H12V17M10 17H14');
export const AlertTriangle = icon('M3 21L12 3L21 21ZM12 10V14M12 17V17.2');
export const Ban = icon(ring + 'M5 5L19 19');
export const Globe = icon(ring + 'M3 12H21M12 3Q3 12 12 21Q21 12 12 3');
export const BadgePercent = icon(ring + 'M8 16L16 8M8 8L8.3 8M16 16H16.3');
export const BellRing = icon('M4 17Q6 14 6 10C6 1 18 1 18 10Q18 14 20 17ZM10 21H14M3 8L4 4M20 4L21 8');
export const Activity = icon('M3 13H7L10 3L14 21L17 11H21');
export const TrendingUp = icon('M3 18L9 10L13 14L21 5H15M21 5L21 12');
export const BarChart3 = icon('M3 3V21H21M8 16V12M13 16V5M18 16V9');
export const Zap = icon('M14 3L4 14H11L10 21L20 10H13Z');
export const Snowflake = icon(flake);
export const ThermometerSnowflake = icon('M5 14V6C5 2 10 2 10 6V14A3.75 3.75 0 1 1 5 14ZM17 4V15M13 7L21 12M13 12L21 7');
export const Droplets = icon('M9 6C7 10 3 12 3 15A6 6 0 0 0 15 15Q15 13 9 6ZM15 7L18 3Q24 12 18 12');
export const Tag = icon('M3 3L12 3L21 13L13 21L3 12ZM8 8L8.4 8');
export const Wallet = icon('M20 8L4 8Q2.5 6 5 5L17 3V7M3 7L4 21H20V8M21 12H15V16H21Z');
export const PackageCheck = icon(crate + 'M15 17L18 20L21 14');
export const PackagePlus = icon(crate + 'M15 17H21M18 14V21');
export const PackageSearch = icon(crate + 'M17 12a3 3 0 1 0 .1 0M19 18L21 21');
export const Boxes = icon('M7 3H17V12H7ZM3 12H21V21H3ZM12 12V21M12 3V6M7 12V15M17 12V15');
export const Scale = icon('M12 3V21M7 21H17M4 6H20M5 6L3 15Q5 19 7 15ZM19 6L17 15Q19 19 21 15Z');
export const Building2 = icon('M4 21V3H14V21M14 9H21V21H3M8 7H10M8 12H10M8 21V17M18 13V16');
export const LayoutGrid = icon('M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z');
export const List = icon('M3 5H4M3 12H4M3 19H4M9 5H21M9 12H21M9 19H21');
export const FileText = icon(page + 'M8 8H15M8 12H16M8 16H13');
export const Film = icon(page + 'M8 3V21M16 3V21M4 8H8M16 8H19M4 16H8M16 16H19M8 12H16');
export const Image = icon(page + 'M4 17L10 11L14 16L17 13L20 16M14 7H14.5');
export const Camera = icon('M3 7H7L9 4H15L17 7H21V20H3ZM12 10a4 4 0 1 0 .1 0');
export const Copy = icon('M8 8H21V21H8ZM3 16V3H16');
export const ClipboardCheck = icon(board + 'M7 14L10 17L16 11');
export const ClipboardList = icon(board + 'M8 12H16M8 16H14');
export const Calculator = icon(page + 'M8 7H15M8 12H8.1M12 12H12.1M16 12H16.1M8 17H8.1M12 17H12.1M16 17H16.1');
export const CalendarClock = icon('M10 20H3V5H21V10M8 3V7M16 3V7M3 10H16M16 14V16L18 17' + circle(16, 16, 5));
export const Printer = icon('M6 18H3V8H21V18H18M6 8V3H18V8M6 14H18V21H6ZM17 11H18');
export const Pencil = icon('M3 21L4 15L16 3L21 8L9 20ZM13 6L18 11');
export const Trash2 = icon('M3 6H21M8 6V3H16V6M5 6L6 21H18L19 6M10 10V17M14 10V17');
export const SlidersHorizontal = icon('M3 7H6M11 7H21M8 4a3 3 0 1 0 .1 0M3 17H13M19 17H21M16 14a3 3 0 1 0 .1 0');
export const Settings = icon('M10 3H14L15 5L19 4L21 8L19 11L21 14L20 18H16L14 21H10L8 18H4L3 14L5 11L3 8L5 4L9 5ZM12 8a4 4 0 1 0 .1 0');

export const ClipboardClock = icon(
  'M9 3H15V7H9ZM9 5H6Q4 5 4 7V19Q4 21 6 21H10M15 5H18Q20 5 20 7V9' +
  circle(16, 16, 6) + 'M16 13V16L18 17'
);
export const Scissors = icon(
  circle(6, 6, 3) + circle(6, 18, 3) + 'M8.12 8.12L20 20M8.12 15.88L20 4'
);
export const ColdChainTruck = icon(
  'M4 17H1.5V3H14V17H9M14 9H18L21 13V17H20' +
  circle(6.5, 18, 2.5) + circle(17.5, 18, 2.5) +
  'M7.5 5.8V14M4 8L11 12M4 12L11 8'
);
export const Weight = icon(circle(12, 5, 3) + 'M6 8H18L21 21H3Z');

import {
  Activity,
  AirVent,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  CircleAlert,
  Cloud,
  CloudSun,
  Download,
  Ellipsis,
  Eye,
  Hand,
  House,
  Info,
  Lightbulb,
  Lock,
  MapPinned,
  Maximize2,
  Monitor,
  Moon,
  Power,
  RotateCcw,
  Settings,
  Shield,
  Sun,
  SlidersHorizontal,
  Timer,
  TriangleAlert,
  UserRoundCheck,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'

type MwsIconProps = {
  name: string
  size?: number
  className?: string
  title?: string
  strokeWidth?: number
}

const icons: Record<string, LucideIcon> = {
  alert: TriangleAlert,
  arrow: ArrowRight,
  automation: SlidersHorizontal,
  building: Building2,
  calendar: CalendarClock,
  check: Check,
  chevronRight: ChevronRight,
  clock: Timer,
  close: X,
  cloud: Cloud,
  diagnostics: Activity,
  download: Download,
  fullscreen: Maximize2,
  home: House,
  info: Info,
  itRoom: Monitor,
  light: Lightbulb,
  lock: Lock,
  makerspace: Wrench,
  manualHold: Hand,
  mapArea: MapPinned,
  monitor: Monitor,
  more: Ellipsis,
  moon: Moon,
  occupancy: UserRoundCheck,
  overtime: CalendarClock,
  power: Power,
  restore: RotateCcw,
  rooms: Users,
  schedule: CalendarClock,
  settings: Settings,
  shield: Shield,
  snow: AirVent,
  sun: Sun,
  hvac: AirVent,
  timer: Timer,
  tools: Wrench,
  visibility: Eye,
  weather: CloudSun,
}

export function MwsIcon({
  name,
  size = 20,
  className = '',
  title,
  strokeWidth = 1.8,
}: MwsIconProps) {
  const Icon = icons[name] ?? CircleAlert

  return (
    <Icon
      size={size}
      className={`mws-icon ${className}`.trim()}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      strokeWidth={strokeWidth}
    />
  )
}

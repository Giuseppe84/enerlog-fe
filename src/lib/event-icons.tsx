// Salva come src/lib/event-icons.tsx (o dove tieni le utility del frontend)
//
// Il database salva il NOME dell'icona (es. "MapPin"). Questa mappa la traduce
// nel componente lucide. Usa una lista esplicita invece di importare tutte le
// icone, per non appesantire il bundle. Per aggiungere un'icona: importala e
// inseriscila nella mappa.
import {
  BadgeCheck,
  Bell,
  Calendar,
  CalendarClock,
  CircleCheck,
  CirclePause,
  CirclePlay,
  CircleX,
  ClipboardCheck,
  Euro,
  FileCheck,
  FileInput,
  FileSearch,
  FileSignature,
  FileWarning,
  FolderOpen,
  Hammer,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Play,
  Power,
  Receipt,
  RefreshCw,
  Ruler,
  Send,
  Stamp,
  StickyNote,
  Sun,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react"

export const EVENT_ICONS: Record<string, LucideIcon> = {
  BadgeCheck,
  Bell,
  Calendar,
  CalendarClock,
  CircleCheck,
  CirclePause,
  CirclePlay,
  CircleX,
  ClipboardCheck,
  Euro,
  FileCheck,
  FileInput,
  FileSearch,
  FileSignature,
  FileWarning,
  FolderOpen,
  Hammer,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Play,
  Power,
  Receipt,
  RefreshCw,
  Ruler,
  Send,
  Stamp,
  StickyNote,
  Sun,
  Users,
  Zap,
}

export const EVENT_ICON_NAMES = Object.keys(EVENT_ICONS)

export function EventIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && EVENT_ICONS[name]) || Calendar
  return <Icon className={className} />
}
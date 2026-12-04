// src/components/staff/Icon.tsx — icons used on admin and helper pages, chosen by name from the content.
import {
  Activity, ArrowDown, ArrowRight, ArrowUp, BarChart3, Bell, Briefcase, CalendarDays, Check, ChevronDown, Clock, Download, ExternalLink,
  Eye, FileText, Frown, GraduationCap, Grid2x2, Headphones, Heart, IdCard, Info, Key, LayoutGrid, List, Lock, LogOut, Mail, Megaphone,
  MessageSquare, Pencil, Phone, Plus, Search, Send, Settings, Shield, ShieldCheck, Smile, SquarePen, Star, Trash2, TriangleAlert,
  User, UserMinus, UserPlus, Users, Zap, House, Menu, X, Unlock, CircleCheck,
} from "lucide-react";

const ICONS = {
  home: House, mail: Mail, users: Users, edit: SquarePen, alert: TriangleAlert, star: Star, clock: Clock, settings: Settings,
  logout: LogOut, search: Search, external: ExternalLink, bell: Bell, chevron: ChevronDown, file: FileText, smile: Smile, frown: Frown,
  phone: Phone, shieldCheck: ShieldCheck, shield: Shield, lock: Lock, unlock: Unlock, cap: GraduationCap, pulse: Activity, userPlus: UserPlus,
  userMinus: UserMinus, send: Send, download: Download, chart: BarChart3, list: List, heart: Heart, grid: LayoutGrid, grid2: Grid2x2,
  briefcase: Briefcase, zap: Zap, info: Info, eye: Eye, check: Check, checkCircle: CircleCheck, pencil: Pencil, trash: Trash2, up: ArrowUp,
  down: ArrowDown, megaphone: Megaphone, idcard: IdCard, key: Key, headphones: Headphones, user: User, plus: Plus, arrow: ArrowRight,
  message: MessageSquare, calendar: CalendarDays, menu: Menu, close: X,
} as const;

export type IconName = keyof typeof ICONS;

export default function Icon({ name, className, strokeWidth }: { name: string; className?: string; strokeWidth?: number }) {
  const C = ICONS[name as IconName] ?? Info;
  return <C aria-hidden="true" className={className} strokeWidth={strokeWidth} />;
}

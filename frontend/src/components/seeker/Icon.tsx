// src/components/seeker/Icon.tsx — maps the icon names used in the content to icons.
// The admin picks one of these names; anything else shows a neutral dot.
import {
  Annoyed, ArrowLeft, ArrowRight, Bell, BookOpen, Brain, CheckCircle2, ChevronDown, ChevronRight, Circle, ClipboardCheck,
  Compass, Frown, HandHeart, HeartPlus, Headphones, Home, Info, LifeBuoy, Mail, MapPin, Meh, MonitorSmartphone,
  PersonStanding, Phone, Play, Search, Send, Settings, ShieldCheck, Smile, Sprout, TrendingUp, UserRound, Users, Zap,
  type LucideIcon, type LucideProps,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  home: Home, compass: Compass, settings: Settings, info: Info, bell: Bell, user: UserRound, search: Search,
  "hand-heart": HandHeart, users: Users, "shield-check": ShieldCheck, sprout: Sprout, brain: Brain, "trending-up": TrendingUp,
  "person-standing": PersonStanding, "heart-plus": HeartPlus, monitor: MonitorSmartphone, "book-open": BookOpen,
  lifebuoy: LifeBuoy, smile: Smile, meh: Meh, frown: Frown, annoyed: Annoyed, mail: Mail, phone: Phone, "map-pin": MapPin,
  zap: Zap, send: Send, check: CheckCircle2, clipboard: ClipboardCheck, headphones: Headphones, play: Play,
  "arrow-right": ArrowRight, "arrow-left": ArrowLeft, "chevron-down": ChevronDown, "chevron-right": ChevronRight,
};

export default function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = MAP[name] ?? Circle;
  return <C aria-hidden="true" {...props} />;
}

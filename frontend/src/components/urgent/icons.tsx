// src/components/urgent/icons.tsx
// Icon presets for help cards (manual Section 6). The admin picks a key; nothing else is allowed.
import {
  Cross, HandHeart, HeartHandshake, Landmark, LifeBuoy, MessageCircle, Phone, Shield, UsersRound, VenusAndMars,
  type LucideIcon,
} from "lucide-react";
import type { IconKey, IconStyle } from "@/lib/urgent-support";

export const ICONS: Record<IconKey, LucideIcon> = {
  university: Landmark,
  "medical-cross": Cross,
  "heart-handshake": HeartHandshake,
  children: UsersRound,
  gender: VenusAndMars,
  "hands-leaf": HandHeart,
  phone: Phone,
  shield: Shield,
  lifebuoy: LifeBuoy,
  message: MessageCircle,
};

// background of the circle, icon colour, filled icon
export const STYLES: Record<IconStyle, { bg: string; color: string; fill: boolean }> = {
  blue: { bg: "linear-gradient(180deg, #003CEC, #0028DC)", color: "#FFFFFF", fill: false },
  "white-red": { bg: "#FFFFFF", color: "#E8001C", fill: true },
  indigo: { bg: "linear-gradient(180deg, #2410C4, #1810B8)", color: "#FFFFFF", fill: false },
  green: { bg: "linear-gradient(180deg, #04A07C, #009458)", color: "#FFFFFF", fill: false },
  purple: { bg: "linear-gradient(180deg, #9420E4, #8818DC)", color: "#FFFFFF", fill: false },
  "white-green": { bg: "#FFFFFF", color: "#3FA535", fill: false },
};

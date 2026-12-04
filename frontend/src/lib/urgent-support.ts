// src/lib/urgent-support.ts
// Types and checks for the "Need help now" panel (safe to use in the browser too).
// The data itself is loaded by getUrgentSupport() in src/lib/server/urgent.ts (content key "urgent.support").

export type ContactActionType = "CALL" | "LINK";

export type IconKey =
  | "university" | "medical-cross" | "heart-handshake" | "children" | "gender" | "hands-leaf"
  | "phone" | "shield" | "lifebuoy" | "message";

export type IconStyle = "blue" | "white-red" | "indigo" | "green" | "purple" | "white-green";

export type EmergencyButton = { label: string; phone: string };

export type UrgentSettings = {
  enabled: boolean;
  title: string;
  subtitle: string;
  dangerLabel: string;
  emergencyButtons: EmergencyButton[];
  sectionTitle: string;
  whatNowTitle: string;
  whatNowSteps: string[];
  nonUrgentTitle: string;
  nonUrgentSubtitle: string;
  nonUrgentButtonLabel: string;
  nonUrgentHref: string;
};

export type HelpContact = {
  id: string;
  title: string;
  description: string;
  actionType: ContactActionType;
  phone: string;
  buttonLabel: string;
  href: string;
  iconKey: IconKey;
  iconStyle: IconStyle;
  sortOrder: number;
  isVisible: boolean;
  lastVerifiedAt: string | null;
  hours: string;
};

export type UrgentSupportData = { settings: UrgentSettings; contacts: HelpContact[] };

export const ICON_KEYS: IconKey[] = ["university", "medical-cross", "heart-handshake", "children", "gender", "hands-leaf", "phone", "shield", "lifebuoy", "message"];
export const ICON_STYLES: IconStyle[] = ["blue", "white-red", "indigo", "green", "purple", "white-green"];

const lineCount = (s: string) => s.split("\n").length;
const fits = (s: unknown, max: number, maxLines = 1) =>
  typeof s === "string" && s.trim().length > 0 && s.length <= max && lineCount(s) <= maxLines;

/** Keeps digits and a leading +. Returns null unless 2 to 16 digits remain. */

export function telDigits(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  const digits = cleaned.replace(/\+/g, "");
  return digits.length >= 2 && digits.length <= 16 ? cleaned : null;
}

const validHref = (h: string) => h.startsWith("/") || h.startsWith("https://");

/** Why a contact is not shown to students, or null when it is shown. Used by the admin page too. */
export function hiddenReason(c: HelpContact): string | null {
  if (!c.isVisible) return "Switched off";
  return validContact(c) ? null : c.actionType === "CALL" ? "Phone number missing or invalid" : "Link missing or invalid";
}

export function validContact(c: HelpContact): boolean {
  if (!c.isVisible) return false;
  if (!fits(c.title, 48, 2) || !fits(c.description, 60, 2) || !fits(c.buttonLabel, 24)) return false;
  if (!ICON_KEYS.includes(c.iconKey) || !ICON_STYLES.includes(c.iconStyle)) return false;
  if (c.actionType === "CALL") {
    const digits = (c.phone ?? "").replace(/\D/g, "");
    return telDigits(c.phone ?? "") !== null && digits.length >= 3;
  }
  if (c.actionType === "LINK") return typeof c.href === "string" && validHref(c.href);
  return false;
}

export function settingsErrors(s: UrgentSettings): string[] {
  const errors: string[] = [];
  if (!fits(s.title, 40)) errors.push("title");
  if (!fits(s.subtitle, 110, 2)) errors.push("subtitle");
  if (!fits(s.dangerLabel, 28)) errors.push("dangerLabel");
  if (!Array.isArray(s.emergencyButtons) || s.emergencyButtons.length < 1 || s.emergencyButtons.length > 2 ||
      s.emergencyButtons.some((b) => !fits(b.label, 14) || telDigits(b.phone) === null)) errors.push("emergencyButtons");
  if (!fits(s.sectionTitle, 32)) errors.push("sectionTitle");
  if (!fits(s.whatNowTitle, 36)) errors.push("whatNowTitle");
  if (!Array.isArray(s.whatNowSteps) || s.whatNowSteps.length < 1 || s.whatNowSteps.length > 3 ||
      s.whatNowSteps.some((t) => !fits(t, 60, 2))) errors.push("whatNowSteps");
  if (!fits(s.nonUrgentTitle, 32)) errors.push("nonUrgentTitle");
  if (!fits(s.nonUrgentSubtitle, 48)) errors.push("nonUrgentSubtitle");
  if (!fits(s.nonUrgentButtonLabel, 22)) errors.push("nonUrgentButtonLabel");
  if (!fits(s.nonUrgentHref, 200) || !s.nonUrgentHref.startsWith("/")) errors.push("nonUrgentHref");
  return errors;
}

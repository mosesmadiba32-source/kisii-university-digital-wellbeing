// src/lib/urgent-support.ts
// Single source of the "Need help now" panel content.
// Now: reads the seed file. Backend phase: replace the body of loadRaw() with the API call
// (GET {API_URL}/public/urgent-support). Nothing else changes.
import seed from "@/content/urgent-support.seed.json";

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
};

export type UrgentSupportData = { settings: UrgentSettings; contacts: HelpContact[] };

const ICON_KEYS: IconKey[] = ["university", "medical-cross", "heart-handshake", "children", "gender", "hands-leaf", "phone", "shield", "lifebuoy", "message"];
const ICON_STYLES: IconStyle[] = ["blue", "white-red", "indigo", "green", "purple", "white-green"];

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

function validContact(c: HelpContact): boolean {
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

function settingsErrors(s: UrgentSettings): string[] {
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

async function loadRaw(): Promise<UrgentSupportData> {
  return seed as UrgentSupportData;
}

export async function getUrgentSupport(): Promise<UrgentSupportData> {
  const raw = await loadRaw();
  const errors = settingsErrors(raw.settings);
  if (errors.length > 0) {
    throw new Error(`urgent-support settings invalid: ${errors.join(", ")}`);
  }
  const contacts = raw.contacts.filter(validContact).sort((a, b) => a.sortOrder - b.sortOrder);
  return { settings: raw.settings, contacts };
}

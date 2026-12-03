// src/content/landing.ts
// Every word, link and photo on the landing page lives in this file.
// Text is copied exactly from the approved mockup. Do not reword it.
// \n marks a line break exactly where the mockup breaks the line.

export const LINKS = {
  signIn: "/sign-in",
  getStarted: "/get-started",
  learnMore: "#getting-started",
  checkIn: "/check-in",
  appointments: "/appointments",
  resources: "/resources",
  urgentSupport: "/urgent-support",
  terms: "/terms",
  privacy: "/privacy",
} as const;

export const HEADER = {
  universityLine1: "KISII",
  universityLine2: "UNIVERSITY",
  productWord1: "Digital",
  productWord2: "Wellbeing",
  signIn: "Sign In",
  getStarted: "Get started",
} as const;

export const HERO = {
  line1: "Your Wellbeing,",
  line2: "Our Priority",
  text: "A supportive space to check in, seek help,\nand thrive at Kisii University.",
  primary: "Get Started",
  secondary: "Learn More",
} as const;

export const CARDS = [
  { title: "Wellbeing Check-in", text: "Take a moment to reflect\non how you are feeling.", href: LINKS.checkIn, icon: "HeartPulse" },
  { title: "Counselling Appointments", text: "Book a session with a qualified\ncounsellor.", href: LINKS.appointments, icon: "CalendarDays" },
  { title: "Self-help Resources", text: "Explore practical tools for\nstress, anxiety and more.", href: LINKS.resources, icon: "BookOpen" },
  { title: "Urgent Support", text: "Find emergency contacts\nand immediate help.", href: LINKS.urgentSupport, icon: "LifeBuoy" },
] as const;

export const STEPS_SECTION = {
  eyebrow: "GETTING STARTED",
  heading: "Getting support is simple",
  text: "Follow these easy steps to access the support you need.",
  steps: [
    { n: 1, title: "Create an Account", text: "Sign up with your university email.", icon: "UserRoundPlus" },
    { n: 2, title: "Explore Support Options", text: "Check in, browse resources or\nbook a session.", icon: "Laptop" },
    { n: 3, title: "Connect with Help", text: "Get the right support, when\nyou need it.", icon: "HeartHandshake" },
  ],
} as const;

export const FOOTER = {
  terms: "Terms and Conditions",
  privacy: "Privacy Policy",
  copyright: "© 2026 Kisii University | Digital Wellbeing. All rights reserved.",
} as const;

export const NEED_HELP = { label: "Need help now", href: LINKS.urgentSupport } as const;

// The four hero photos, in the order the owner set. Never reorder.
export const HERO_PHOTOS = [
  { src: "/images/landing/01-campus-building.png", width: 1536, height: 1024,
    alt: "Kisii University main campus buildings and grounds on a sunny day", position: "50% 45%" },
  { src: "/images/landing/02-auditorium.png", width: 1600, height: 770,
    alt: "Students and staff seated in a Kisii University auditorium", position: "50% 50%" },
  { src: "/images/landing/03-workshop.png", width: 1580, height: 770,
    alt: "Participants at a Kisii University workshop listening to a presenter", position: "72% 50%" },
  { src: "/images/landing/04-group-photo.png", width: 1280, height: 840,
    alt: "Group photo of participants at a Kisii University event", position: "50% 35%" },
] as const;

export const HERO_MOTION = {
  enterDelayMs: 150,   // wait after page load before panel 1 appears
  enterStaggerMs: 250, // gap between panel 1, 2, 3, 4 appearing
  enterDurationMs: 700,
  loop: true,          // false = photos stay still after they appear
  holdMs: 6000,        // time each arrangement stays on screen
  fadeMs: 800,         // length of each change
} as const;

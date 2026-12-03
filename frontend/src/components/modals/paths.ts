// src/components/modals/paths.ts
export type ModalKey = "signin" | "started" | "terms" | "privacy" | "about";

export const MODAL_PATHS: Record<ModalKey, string> = {
  signin: "/sign-in",
  started: "/get-started",
  terms: "/terms",
  privacy: "/privacy",
  about: "/about",
};

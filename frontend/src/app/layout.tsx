import type { Metadata } from "next";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/plus-jakarta-sans/700-italic.css";
import "@fontsource/dancing-script/700.css";
import "./globals.css";
import { SiteTextProvider } from "@/components/site/SiteText";
import { getPublicContent } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Kisii University Digital Wellbeing",
  description: "Confidential wellbeing and counselling support for Kisii University students.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Landing and popup text: cached, and refreshed the moment an admin saves it.
  const [landing, modals, settings] = await Promise.all([getPublicContent("site.landing"), getPublicContent("site.modals"), getPublicContent("app.settings")]);
  return (
    <html lang="en">
      <body>
        <SiteTextProvider value={{ landing, modals, crest: settings.crest }}>{children}</SiteTextProvider>
      </body>
    </html>
  );
}

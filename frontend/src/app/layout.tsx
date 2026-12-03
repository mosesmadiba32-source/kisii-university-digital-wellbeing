import type { Metadata } from "next";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/plus-jakarta-sans/700-italic.css";
import "@fontsource/dancing-script/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kisii University Digital Wellbeing",
  description: "Confidential wellbeing and counselling support for Kisii University students.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";
import { inter, interExt, playfair, playfairExt } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_NG",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#111D2D",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={`${playfair.variable} ${playfairExt.variable} ${inter.variable} ${interExt.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-ivory text-charcoal font-sans">{children}</body>
    </html>
  );
}

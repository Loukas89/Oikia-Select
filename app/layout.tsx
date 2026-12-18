import type { Metadata } from "next";
import { SiteChrome } from "@/components/site-chrome";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { isPublicSite, siteUrl } from "@/lib/site-settings";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl || (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000")),
  robots: { index: isPublicSite, follow: isPublicSite },
  title: {
    default: "Nikia Select | Curated Real Estate",
    template: "%s | Nikia Select",
  },
  description:
    "Επιλεγμένα ακίνητα που ταιριάζουν στις ανάγκες και στον τρόπο ζωής σου.",
  openGraph: {
    title: "Nikia Select",
    description: "Find the place that fits your life.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Nikia Select" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nikia Select",
    description: "Find the place that fits your life.",
    images: ["/og.png"],
  },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="el" data-scroll-behavior="smooth">
      <body className="antialiased">
        <SiteChrome><SiteHeader showDemo={!isPublicSite} /></SiteChrome>
        {children}
        <SiteChrome><SiteFooter /></SiteChrome>
      </body>
    </html>
  );
}

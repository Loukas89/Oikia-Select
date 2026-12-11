import type { Metadata } from "next";
import { SiteChrome } from "@/components/site-chrome";
import { isPublicSite, siteUrl } from "@/lib/site-settings";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  robots: { index: isPublicSite, follow: isPublicSite },
  title: {
    default: "Oikia Select | Curated Real Estate",
    template: "%s | Oikia Select",
  },
  description:
    "Επιλεγμένα ακίνητα που ταιριάζουν στις ανάγκες και στον τρόπο ζωής σου.",
  openGraph: {
    title: "Oikia Select",
    description: "Find the place that fits your life.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Oikia Select" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Oikia Select",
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
        <SiteChrome position="header" />
        {children}
        <SiteChrome position="footer" />
      </body>
    </html>
  );
}

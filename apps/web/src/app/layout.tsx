import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import { RouteBreadcrumbs } from "@/components/Breadcrumbs";
import { MotionPreferenceProvider } from "@/components/MotionProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSiteUrl } from "@/domain/site-url";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Bharat Air Defence Atlas | Independent Indian SAM Heritage Archive",
  description:
    "Independent, source-audited digital reference archive documenting India's surface-to-air missile history, industrial ecosystem, and primary official records.",
  openGraph: {
    type: "website",
    siteName: "Bharat Air Defence Atlas",
    title: "Bharat Air Defence Atlas | Independent Indian SAM Heritage Archive",
    description:
      "Independent, source-audited digital reference archive documenting India's surface-to-air missile history, industrial ecosystem, and primary official records.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="museum"
      className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-canvas text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[4px] focus:bg-accent focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-semibold focus:text-on-accent"
        >
          Skip to main content
        </a>
        <MotionPreferenceProvider>
          <div className="flex min-h-[100dvh] flex-col">
            <SiteHeader />
            <main id="main-content" className="flex-1">
              <RouteBreadcrumbs />
              {children}
            </main>
            <SiteFooter />
          </div>
        </MotionPreferenceProvider>
      </body>
    </html>
  );
}

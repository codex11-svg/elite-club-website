import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";
import { Mouse_Memoirs, DM_Sans } from "next/font/google";
import "./globals.css";
import { MotionConfig } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ScrollToTop from "@/components/ui/ScrollToTop";
import ScrollProgress from "@/components/ui/ScrollProgress";
import { SiteContentProvider } from "@/lib/SiteContentContext";

const mouseMemoirs = Mouse_Memoirs({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-mouse-memoirs",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined);

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#1246B5",
};

export const metadata: Metadata = {
  ...(rawSiteUrl ? { metadataBase: new URL(rawSiteUrl) } : {}),
  title: {
    default: "The Elite Club | AIKTC — Dept. of Electronics & Computer Science",
    template: "%s | The Elite Club AIKTC",
  },
  description:
    "The Elite Club under the Department of Electronics & Computer Science Engineering, Anjuman-I-Islam Kalsekar Technical Campus (AIKTC), New Panvel. Created by Nihal Mujawar, 3rd Year ECS Student.",
  authors: [{ name: "Nihal Mujawar (3rd Year ECS Student)" }],
  creator: "Nihal Mujawar, 3rd Year ECS Student",
  keywords: [
    "The Elite Club",
    "AIKTC",
    "Electronics and Computer Science",
    "ECS",
    "IoT",
    "Embedded Systems",
    "AI/ML",
    "Hackathon",
    "Nihal Mujawar",
  ],
  openGraph: {
    title: "The Elite Club | AIKTC — Built Bold. Code Fresh.",
    description:
      "Where embedded hardware meets modern software. Explore events, faculty, media, and Gen-0, Gen-1 & Gen-2 of The Elite Club at AIKTC.",
    url: "/",
    siteName: "The Elite Club | AIKTC",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Elite Club | AIKTC — Built Bold. Code Fresh.",
    description:
      "Where embedded hardware meets modern software. Workshops, hackathons, IoT & AI/ML at AIKTC, New Panvel.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${mouseMemoirs.variable} ${dmSans.variable}`}>
      <body className="bg-[#F4F7FC] text-[#091529] antialiased min-h-[100dvh] overflow-x-clip">
        <MotionConfig reducedMotion="user">
          <SiteContentProvider>
            <ScrollProgress />
            <Navbar />
            <main className="w-full min-w-0">{children}</main>
            <Footer />
            <ScrollToTop />
          </SiteContentProvider>
        </MotionConfig>
        <Analytics />
      </body>
    </html>
  );
}

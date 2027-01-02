import { connection } from "next/server";
import { sitePayload } from "@/lib/sitePayload";
import { campusDate } from "@/lib/eventStatus";
import { CampusDay } from "@/lib/useCampusDate";
import { siteUrl } from "@/lib/seo";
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
  weight: "variable",
  variable: "--font-dm-sans",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#1246B5",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "The Elite Club | AIKTC",
  creator: "Nihal Mujawar",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection();
  const initial = await sitePayload().catch(() => ({content:{}}));
  return (
    <html lang="en" className={`${mouseMemoirs.variable} ${dmSans.variable}`}>
      <body className="bg-[#F4F7FC] text-[#091529] antialiased min-h-[100dvh] overflow-x-clip">
        <noscript><style>{`main [style*="opacity:0"], footer [style*="opacity:0"] { opacity:1!important; transform:none!important }`}</style></noscript>
        <MotionConfig reducedMotion="user">
          <CampusDay initial={campusDate()}>
          <SiteContentProvider initial={initial}>
            <ScrollProgress />
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-white focus:p-3">Skip to content</a>
            <Navbar />
            <main id="main" tabIndex={-1} className="w-full min-w-0">{children}</main>
            <Footer />
            <ScrollToTop />
          </SiteContentProvider>
          </CampusDay>
        </MotionConfig>
        {process.env.VERCEL === "1" && <Analytics />}
      </body>
    </html>
  );
}

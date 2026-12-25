import type { Metadata, Viewport } from "next";
import { NowPlaying } from "@/components/now-playing";
import { SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

const description = "Free sound clips for soundboards. Play, download and share.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: `${SITE_NAME}: free soundboard clips`, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: { siteName: SITE_NAME, type: "website", description },
};

export const viewport: Viewport = { themeColor: "#fafafa", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {children}
        {/* Lives here so a clip keeps playing when you change page. */}
        <NowPlaying />
      </body>
    </html>
  );
}

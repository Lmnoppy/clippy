import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const soundsOrigin = process.env.SOUNDS_BASE_URL ? new URL(process.env.SOUNDS_BASE_URL).origin : "";

const csp = [
  "default-src 'self'",
  // Next.js puts small inline scripts in each page, and needs eval in development only.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  // Uploaded clips play from Vercel Blob.
  `media-src 'self' https://*.public.blob.vercel-storage.com ${soundsOrigin}`.trim(),
  // Whole sets are fetched and zipped in the browser.
  `connect-src 'self' https://*.public.blob.vercel-storage.com ${soundsOrigin}${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;

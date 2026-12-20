import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/** Remote media hosts, e.g. an S3 bucket or CDN. Comma-separated hostnames. */
const mediaHosts = (process.env.MEDIA_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

/** Optional visitor statistics script, loaded only after consent. */
const analytics = process.env.ANALYTICS_SRC ? ` ${new URL(process.env.ANALYTICS_SRC).origin}` : "";

const csp = [
  "default-src 'self'",
  // Next.js inlines its bootstrap data; dev tooling additionally needs eval.
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}${analytics}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://cdn.discordapp.com ${mediaHosts.map((h) => `https://${h}`).join(" ")}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self'${isProd ? "" : " ws:"}${analytics}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  // Checkout hands the browser to the payment gateway with a form POST.
  "form-action 'self' https://www.payfast.co.za https://sandbox.payfast.co.za https://discord.com",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Lets you build into another folder while the dev server is running.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  serverExternalPackages: ["jsdom", "isomorphic-dompurify", "bcryptjs", "sharp", "nodemailer"],
  // Files read from disk at run time, so hosts that bundle each route take them along.
  // The keys are patterns, so "/og/[...path]" would not match. lru-cache (used by jsdom) has an entry file that only newer Node versions pick.
  outputFileTracingIncludes: {
    "/og/**": ["./assets/fonts/*.woff", "./public/photos/*.webp", "./public/brand/logo.png"],
    "/api/**": ["./public/brand/logo.png"],
    "/**": ["./node_modules/lru-cache/dist/esm/node/**/*"],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // No photo is wider than 2600 pixels, so the default 3840 step only made files bigger.
    deviceSizes: [640, 750, 828, 1080, 1280, 1600, 1920, 2560],
    localPatterns: [{ pathname: "/photos/**" }, { pathname: "/brand/**" }, { pathname: "/api/media/**" }],
    remotePatterns: [
      { protocol: "https", hostname: "cdn.discordapp.com" },
      ...mediaHosts.map((hostname) => ({ protocol: "https" as const, hostname })),
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
        ],
      },
    ];
  },
};

export default nextConfig;

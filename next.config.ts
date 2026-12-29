import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=()",
  },
  // HSTS only bites over HTTPS, so it is inert for local http:// dev.
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  // Otherwise a build copies the files people uploaded on this computer into itself.
  outputFileTracingExcludes: { "/*": ["./storage/**/*"] },
  // scripts/generate-proposal.js runs as its own program, so the build does not
  // see that it needs this library.
  outputFileTracingIncludes: { "/api/proposals/generate": ["./node_modules/docx/package.json", "./node_modules/docx/dist/index.cjs"] },
  // Without online storage a file goes through the app, and src/proxy.ts keeps
  // only the first 10 MB of a request unless told otherwise. A bit over the
  // 50 MB in src/lib/uploads.ts, for the rest of the form.
  experimental: { proxyClientMaxBodySize: "55mb" },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

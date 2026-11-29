import type { NextConfig } from "next";

// ── Hexagonal Fase 0: gateway multiplexor ──
// BACKEND_URL legacy → GATEWAY_URL
// Gateway en Docker: http://gateway:80
// Gateway en local:  http://localhost:8081

const GATEWAY_URL =
  process.env.GATEWAY_URL ||
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === "production" || process.env.DOCKER_CONTAINER === "true"
    ? "http://gateway:80"
    : "http://localhost:8081");

const nextConfig: NextConfig = {
  ...(process.env.NODE_ENV === "production" ? { output: "standalone" as const } : {}),
  skipTrailingSlashRedirect: true,
  compress: true,
  poweredByHeader: false,
  compiler: { removeConsole: process.env.NODE_ENV === "production" },
  experimental: {
    ...(process.env.NODE_ENV === "production" ? { optimizeCss: true } : {}),
    optimizePackageImports: ["lucide-react", "recharts", "@hello-pangea/dnd", "framer-motion"],
  },
  productionBrowserSourceMaps: false,
  reactStrictMode: true,
  turbopack: {},
  webpack: (config, { isServer }) => {
    if (!isServer) config.infrastructureLogging = { level: "error" as const };
    config.watchOptions = { ...config.watchOptions, ignored: ["**/.next/**", "**/node_modules/**", "**/.git/**"] };
    return config;
  },
  async rewrites() {
    return [
      // Hexagonal: cada prefijo va a su servicio via gateway
      { source: "/api/v1/core/:path*", destination: `${GATEWAY_URL}/api/v1/core/:path*` },
      { source: "/api/v1/connect/:path*", destination: `${GATEWAY_URL}/api/v1/connect/:path*` },
      { source: "/api/v1/insight/:path*", destination: `${GATEWAY_URL}/api/v1/insight/:path*` },
      // Compatibilidad legacy: /api/v1/* → gateway → S1 CORE (Strangler Fig)
      { source: "/api/v1/:path*", destination: `${GATEWAY_URL}/api/v1/:path*` },
      { source: "/api/v1", destination: `${GATEWAY_URL}/api/v1` },
      { source: "/uploads/:path*", destination: `${GATEWAY_URL}/uploads/:path*` },
    ];
  },
  async headers() {
    return [
      { source: "/_next/static/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/_next/image/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
  images: {
    unoptimized: false,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1", port: "8000" },
      { protocol: "http", hostname: "localhost", port: "8000" },
      { protocol: "http", hostname: "localhost", port: "8080" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "http", hostname: "gateway", port: "80" },
      { protocol: "http", hostname: "s1-core", port: "8000" },
      { protocol: "http", hostname: "s2-connect", port: "8001" },
      { protocol: "http", hostname: "s3-insight", port: "8002" },
    ],
  },
};

export default nextConfig;


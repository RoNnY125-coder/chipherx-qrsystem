import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Proxy API calls to the Express backend (uses BACKEND_URL on Vercel, localhost:5000 locally)
  async rewrites() {
    const configuredBackendUrl = process.env.BACKEND_URL?.trim();
    const isProduction = process.env.VERCEL || process.env.NODE_ENV === "production";
    if (isProduction && !configuredBackendUrl) {
      throw new Error("BACKEND_URL must be set for production builds");
    }
    const backendUrl = (configuredBackendUrl || "http://localhost:5000").replace(/\/+$/, "");
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

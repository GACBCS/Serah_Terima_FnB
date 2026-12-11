import type { NextConfig } from "next";

// Cache Components is left off on purpose: every page in this app depends on
// the logged-in user and live stock data, so all routes render per request.
const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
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

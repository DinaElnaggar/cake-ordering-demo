import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true, // writes /cart/index.html, which GitHub Pages can serve
  basePath: process.env.NEXT_PUBLIC_BASE_PATH, // e.g. /cake-ordering-demo on github.io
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

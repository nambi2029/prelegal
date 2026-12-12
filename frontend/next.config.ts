import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev server only serves its client scripts to `localhost` by default.
  // Without this, opening http://127.0.0.1:3000 shows a page that never becomes
  // interactive (the form doesn't update the preview and downloads do nothing).
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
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

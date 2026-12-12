import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app is built to static files in `out/`, which the FastAPI backend serves.
  // Static export doesn't support `cacheComponents` or `partialPrefetching`, so
  // they are off. See node_modules/next/dist/docs/app/guides/static-exports.md.
  output: "export",
  // Emit `login/index.html` (not `login.html`) so the backend's static file
  // server can serve every route without special rewrites.
  trailingSlash: true,
  // The dev server only serves its client scripts to `localhost` by default.
  // Without this, opening http://127.0.0.1:3000 shows a page that never becomes
  // interactive (the form doesn't update the preview and downloads do nothing).
  allowedDevOrigins: ["127.0.0.1"],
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

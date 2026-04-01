import { defineConfig } from "vite";

export default defineConfig({
  // Allow large static assets (splat files can be 50-200MB)
  server: {
    fs: {
      allow: [".."],
    },
  },
  assetsInclude: ["**/*.spz", "**/*.rad", "**/*.glb", "**/*.ply"],
  optimizeDeps: {
    exclude: ["@sparkjsdev/spark", "@dimforge/rapier3d-compat"],
  },
  build: {
    target: "esnext",
  },
});

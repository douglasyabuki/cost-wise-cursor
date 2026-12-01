import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import handleAiCodingDaily from "./api/ai-coding-daily.ts";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "ai-coding-daily-api",
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          if (request.url?.split("?", 1)[0] !== "/api/ai-coding-daily") {
            next();
            return;
          }

          void handleAiCodingDaily(request, response);
        });
      },
    },
  ],

  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },

  server: {
    proxy: {
      "^/cursor-docs/docs/models-and-pricing\\.md$": {
        target: "https://docs.grok.com",
        changeOrigin: true,
        secure: true,
        rewrite: () => "/build/agents-window/models-and-pricing.md",
      },

      "/deep-swe": {
        target: "https://deepswe.datacurve.ai",
        changeOrigin: true,
        secure: true,
        rewrite: (requestPath) => requestPath.replace(/^\/deep-swe/, ""),
      },

      "/frontier-code": {
        target: "https://cognition.com",
        changeOrigin: true,
        secure: true,
        rewrite: (requestPath) => requestPath.replace(/^\/frontier-code/, ""),
      },

      "^/ramp-swe-bench/results\\.csv(?:\\.gz)?$": {
        target: "https://labs.ramp.com",
        changeOrigin: true,
        rewrite: (requestPath) =>
          requestPath.replace(/^\/ramp-swe-bench/, "/swebench/v2/data/v21"),
      },
    },
  },
});

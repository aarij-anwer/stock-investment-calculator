import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // `vite` doesn't run functions/, so development uses the deployed prices.
    proxy: { "/api": { target: "https://smartportfolio.pages.dev", changeOrigin: true } },
  },
});

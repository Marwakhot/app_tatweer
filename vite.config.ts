import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the app talks to the website's API (TATWEER, `.\tasks.ps1 up`) through this proxy, so the API and the
// app share one origin and the visitor's passport cookie just works. Point LIWA_API somewhere else to use another API.
const api = process.env.LIWA_API || "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": { target: api, changeOrigin: true }, "/uploads": { target: api, changeOrigin: true } } },
});

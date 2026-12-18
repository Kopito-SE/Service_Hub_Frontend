import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// In development, /api requests are proxied to the Django backend.
// This keeps requests same-origin, so custom headers such as
// X-Guest-Checkout-Token work without any CORS changes.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.VITE_PROXY_TARGET || "http://127.0.0.1:8000";
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { "/api": { target, changeOrigin: true } },
    },
  };
});

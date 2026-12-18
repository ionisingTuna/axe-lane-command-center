import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: mode === "staff" ? "127.0.0.1" : "::",
    ...(mode === "staff" && {
      strictPort: true,
      proxy: { "/api/board": `http://127.0.0.1:${Number(process.env.AXE_BACKEND_PORT ?? 8787)}` },
    }),
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

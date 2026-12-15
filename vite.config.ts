import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A demonstração local é uma SPA independente.
// O plugin Cloudflare será reintroduzido quando a configuração do Worker
// estiver migrada para o formato cloudflare.config.ts.
export default defineConfig({
  plugins: [react()],
});

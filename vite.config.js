import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// DİKKAT: Repo adın "kullaniciadi.github.io" ise base "/" kalsın.
// Eğer normal bir repo ise (örn. "fosfor-bbs"), base: "/fosfor-bbs/" yap.
export default defineConfig({
  plugins: [react()],
  base: "/",
});

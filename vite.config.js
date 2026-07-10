import { defineConfig } from "vite";

export default defineConfig({
  base: "/base-buildlog/",
  server: {
    host: "127.0.0.1",
    port: 4181,
  },
  preview: {
    host: "127.0.0.1",
    port: 4182,
  },
});

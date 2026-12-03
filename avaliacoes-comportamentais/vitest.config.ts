import { defineConfig } from "vitest/config";
export default defineConfig({ test: { root: ".", include: ["tests/engine.test.ts","tests/memory.test.ts"], environment: "node" } });

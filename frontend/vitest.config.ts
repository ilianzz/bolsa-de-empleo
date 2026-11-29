/// <reference types="vitest" />
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./"),
        },
    },
    test: {
        environment: "jsdom",
        globals: true,
        setupFiles: ["./__tests__/setup.ts"],
        css: true,
        include: ["**/*.{test,spec}.{ts,tsx}"],
        exclude: ["node_modules", "e2e"],
        coverage: {
            provider: "v8",
            reporter: ["text", "lcov", "html"],
            include: ["hooks/**", "lib/**", "components/**"],
            exclude: [
                "node_modules",
                "__tests__",
                "e2e",
                "*.config.*",
                ".next",
                "types",
            ],
            thresholds: {
                statements: 30,
                branches: 25,
                functions: 30,
                lines: 30,
            },
        },
    },
});

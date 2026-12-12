import { defineConfig } from "vite";

export default defineConfig({
    server: {
        host: "localhost",
        port: 5173,
        strictPort: true,
        fs: {
            deny: [
                ".env",
                ".env.*",
                "*.{crt,pem}",
                "**/.git/**",
                "**/config/**",
                "**/database/**",
                "**/api/**",
                "**/*.php"
            ]
        },
        proxy: {
            "/api": {
                target: "http://localhost:8000",
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api(?=\/|$)/, "")
            }
        }
    }

});
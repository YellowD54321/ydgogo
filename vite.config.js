import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
export default defineConfig({
    plugins: [
        react(),
        // Service Worker（issue #29）：把打包後的程式、樣式和圖示預先快取，
        // 斷網時重新整理或從主畫面開啟也能載入網站。
        // 棋譜資料本來就存在 IndexedDB，API 在另一個網域，不經過這裡的快取。
        VitePWA({
            // 新版部署後背景更新，使用者下次開啟或重新整理就是新版，不會中途強制重載
            registerType: 'autoUpdate',
            // 在 index.html 注入一支註冊 Service Worker 的小程式，不需要改 React 程式碼
            injectRegister: 'script',
            // 沿用 public/site.webmanifest，不另外產生 manifest
            manifest: false,
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
                // SPA：任何網址在離線時都回 index.html，交給前端路由處理
                navigateFallback: 'index.html',
                cleanupOutdatedCaches: true,
                clientsClaim: true,
                skipWaiting: true,
            },
            // 開發伺服器不啟用，避免快取干擾開發和 E2E 測試
            devOptions: { enabled: false },
        }),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
});

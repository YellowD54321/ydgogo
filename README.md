# Go Garret

在瀏覽器上擺圍棋棋譜的網頁工具：點棋盤落子、自動提子、上一步下一步回看，登入 Google 後可以把棋譜存到雲端。

**線上網站：** [go-garret.com](https://go-garret.com)

![Go Garret 棋盤畫面](docs/images/screenshot-board.jpg)

後端 API 在另一個 repo：[ydgogo-backend](https://github.com/YellowD54321/ydgogo-backend)。

## 功能

- **19 路棋盤：** 點擊落子、黑白自動交替、包圍後自動提子、禁止自殺手。
- **回看棋步：** 上一步、下一步、清除整盤（清除前會跳確認視窗）。
- **手機觸控放大鏡：** 手指按在棋盤上會放大顯示附近區域，可以拖著調整位置，放開才落子，避免在小螢幕上點錯格。
- **不登入也能用：** 每一步都自動存成草稿在瀏覽器的 IndexedDB，重新整理頁面棋局還在。
- **雲端棋譜：** 用 Google 帳號登入後，可以新增、刪除、編輯自己的棋譜，存到後端。
- **離線編輯：** 編輯雲端棋譜時先存在本機並標記待同步，網路恢復時自動送回後端。
- **斷網也能開網站：** 用 Service Worker（`vite-plugin-pwa`）預先快取打包後的程式、樣式和圖示，開過一次之後，斷網重新整理或從主畫面開啟都載得出來。新版部署後會在背景更新，下次開啟就是新版。

## 架構

```mermaid
flowchart LR
  Browser["瀏覽器<br/>React SPA"]
  IDB[("IndexedDB<br/>本機草稿")]
  Google["Google 登入"]
  API["API Gateway"]
  Lambda["Lambda<br/>Node.js 22"]
  DDB[("DynamoDB<br/>單表設計")]

  Browser -- "每一步自動存草稿" --> IDB
  Browser -- "取得 ID Token" --> Google
  Browser -- "REST + JWT" --> API
  API --> Lambda
  Lambda --> DDB
```

登入流程：前端拿 Google 的 ID Token 呼叫 `/login/googleOauth`，如果回 404（還沒註冊）就先呼叫 `/register/googleOauth` 再登入一次。登入成功後拿到後端簽發的 JWT，存在 localStorage，之後的棋譜 API 都帶 `Authorization: Bearer <token>`。

### 技術選擇

| 技術 | 用途與理由 |
| --- | --- |
| React 18 + TypeScript + Vite | 主要框架，Vite 開發伺服器啟動快。 |
| SVG 棋盤 | 棋盤、棋子都是 SVG 畫的，用 `viewBox` 縮放，手機和桌機都清楚，不需要另外載圖片。 |
| IndexedDB | 草稿和待同步的棋譜都存在本機，所以不登入、斷網時也能繼續擺棋。 |
| TanStack Router | 用 `beforeLoad` 做路由守衛，未登入進 `/records` 會被導到 `/login`。 |
| TanStack Query | 管理棋譜列表、新增、刪除這些 API 請求的狀態和快取。 |
| MUI + Tailwind CSS | MUI 提供按鈕、對話框等元件，Tailwind 處理版面。 |
| Jest + Playwright | Jest 測棋盤邏輯和元件，Playwright 跑瀏覽器端的 E2E。 |

### 專案結構

```
src/
  components/   棋盤 GoBoard、觸控放大鏡、操作按鈕、標題列
  pages/        首頁（新棋局）、登入、我的棋譜列表、棋譜編輯
  models/       棋步樹 MoveTree、MoveNode、提子 CaptureService
  services/     草稿 DraftService、同步 SyncService、IndexedDB、API 呼叫
  contexts/     登入狀態、棋步狀態、服務初始化
  hooks/        useMove、useDraftLoader、useSyncOnReconnect 等
e2e/            Playwright 測試
spec/           各功能的設計筆記
docs/           棋譜雲端儲存的功能規格
```

## 本機開發

需要 Node.js 24（CI 用的版本）。

```bash
npm install
```

在專案根目錄建立 `.env.local`（已在 `.gitignore` 中）：

```bash
VITE_API_BASE_URL=http://localhost:3000   # 後端 API 位址，本機跑後端時是 3000
VITE_GOOGLE_CLIENT_ID=你的 Google OAuth Client ID
```

```bash
npm run dev       # 啟動開發伺服器 http://localhost:5173
npm run build     # 型別檢查並打包到 dist/
npm run preview   # 預覽打包結果
npm run lint      # ESLint
```

不設定後端也能打開首頁擺棋，只有登入和雲端棋譜需要後端。

## 測試

### 單元測試（Jest）

```bash
npm test              # 執行所有單元測試
npm run test:watch    # watch 模式
npm run test:coverage # 產生覆蓋率報告
```

### E2E 測試（Playwright）

E2E 測試位於 `e2e/`，會自動啟動 Vite dev server（本地會重用既有 server）。目前涵蓋落子、黑白交替、提子、重整後草稿保留，以及登入前後的路由導向。

`e2e/offline.spec.ts` 例外：Service Worker 只在正式打包版註冊，所以這個檔案由 `offline` project 對 `vite preview`（port 4173）執行，Playwright 會先跑 `npm run build` 再啟動 preview。

```bash
npm run test:e2e         # 執行 E2E 測試（headless）
npm run test:e2e:ui      # 以 UI 模式開啟，可逐步除錯
npm run test:e2e:report  # 開啟上一次的 HTML 報告
```

首次執行前需下載瀏覽器：

```bash
npx playwright install chromium
```

#### 認證繞過

App 透過 Google OAuth 登入，E2E 無法真的走第三方登入頁。
`e2e/fixtures/auth.ts` 會在頁面載入前用 `addInitScript` 注入 mock token 至
localStorage（key 見 `src/constants/authConfig.ts`），讓路由守衛視為已登入。
需要登入的測試改用 `import { test } from './fixtures/auth'` 取得 `authenticatedPage`，
或直接呼叫 `injectAuth(page)`。所用 token 皆為測試假值，不含真實憑證。

後端 API 以 `page.route('http://localhost:3000/records*', ...)` mock，測試不依賴真實後端。

### CI

每個 pull request 和 push 到 `master` 時，GitHub Actions 都會跑：

- lint 和 TypeScript 型別檢查加建置（`.github/workflows/lint-build.yml`，即 `npm run lint` 和 `npm run build`）
- 單元測試（`.github/workflows/unit-test.yml`）
- E2E 測試（`.github/workflows/e2e-test.yml`）

## 部署

正式網站 `https://www.go-garret.com` 放在 **AWS Amplify Hosting**，Amplify 連著這個 GitHub repo，`master` 有新的 commit（PR 合併）就會自動建置和部署，不經過 GitHub Actions，也不需要手動操作。

- **建置設定：** 在 repo 根目錄的 `amplify.yml`（`npm ci`、`npm run build`，輸出 `dist/`）。這個檔案存在時，Amplify 會用它，不用主控台裡存的建置設定，所以要改建置步驟就改這個檔案。
- **環境變數：** 正式版的 `VITE_API_BASE_URL`（後端 API，目前是 `https://api.go-garret.com`）和 `VITE_GOOGLE_CLIENT_ID` 設定在 Amplify 主控台：App → Hosting → Environment variables。這兩個值是在建置時打包進前端的，改了之後要重新部署一次才會生效。repo 裡不放任何 `.env` 檔。
- **單頁應用的網址：** 網址由前端路由處理，Amplify 要有一條 rewrite 規則，把找不到的路徑導回 `/index.html`，重新整理 `/records/...` 這類頁面才不會 404。這條規則設定在 Amplify 主控台的 Rewrites and redirects，不在 `amplify.yml` 裡。這條規則不能蓋掉 `sw.js`、`workbox-*.js`、`registerSW.js` 和 `site.webmanifest`，這幾個檔案要原樣回傳，Service Worker 才裝得起來。
- **網域：** `www.go-garret.com` 在 Amplify 的 Custom domains 設定。後端的 CORS 只允許 `https://www.go-garret.com`，所以網站要用 www 這個網址開。
- **部署紀錄：** 每次部署的建置 log 在 Amplify 主控台該 app 的部署紀錄裡看。

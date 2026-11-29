# Agent 指引

## 專案技術

- 使用 React 19、TypeScript 7、Vite 8，套件管理器為 pnpm。
- 路由使用 `@tanstack/react-router`，開發時根路由載入 `@tanstack/react-router-devtools`。
- 樣式使用 UnoCSS（`presetWind4` 與 `presetIcons`）；共用捷徑目前在 `uno.config.ts` 定義。
- `@mui/material` 與 Emotion 已安裝。需要互動回饋的控制元件（例如 Button、IconButton、Switch、TextField）時優先使用 MUI。
- `@tanstack/react-query`、`@tanstack/react-table`、Axios 已安裝。使用前先確認功能適合，避免為已存在的能力再加入套件。
- Iconify 的 Material Symbols 與 SVG Spinners 圖示集已安裝，可搭配 UnoCSS icons preset 使用。
- React Compiler 已透過 `@rolldown/plugin-babel` 與 `babel-plugin-react-compiler` 啟用，設定位於 `vite.config.ts`。

## 專案結構與慣例

- `src/main.tsx` 是應用程式入口，負責載入 `virtual:uno.css` 並掛載 TanStack Router。
- `src/router.tsx` 建立根路由、`Outlet` 和路由樹；頁面路由定義在 `src/pages/<PageName>/router.ts`，由該頁面的 `index.ts` 匯出並加入路由樹。
- 頁面實作放在 `src/pages/<PageName>/page.tsx`；共用 UI 元件放在 `src/components/`。
- TypeScript 路徑別名 `@/*` 指向 `src/*`。新增匯入時可沿用既有的相對路徑或別名風格。
- UI 使用 React 函式元件與 TypeScript。互動控制元件優先使用 MUI，以沿用其互動與狀態回饋；一般版面、容器及展示內容沿用 React 與 UnoCSS，不必全部改用 MUI。需要共用 token 或捷徑時，修改 `uno.config.ts`。
- TypeScript 啟用 `noUnusedLocals`、`noUnusedParameters`，新增程式碼應移除未使用的匯入、變數與參數。
- Oxlint 規則要求遵守 React Hooks 規則，並對非 null assertion 與大多數 `console` 呼叫發出警告。
- 格式由 Oxfmt 管理：兩格縮排、分號、尾隨逗號，並依設定排序匯入與 Tailwind/UnoCSS 類別。

## 常用指令

- `pnpm dev`：啟動 Vite 開發伺服器。
- `pnpm build`：執行 TypeScript 專案檢查並建立正式版輸出。
- `pnpm lint`：執行 Oxlint。
- `pnpm fmt`：執行 Oxfmt。
- `pnpm preview`：預覽 Vite 建置結果。

## 修改原則

- 先閱讀相關頁面、路由與元件，沿用目前架構完成修改。
- 優先使用已安裝套件；若確實需要新增依賴，先確認沒有可重用的現有套件或瀏覽器能力。
- 新增頁面時，同步確認頁面元件、路由定義及 `src/router.tsx` 的路由樹都有接上。
- 不要只為了整齊而重排或改寫無關程式碼。
